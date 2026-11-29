import { literal, Op, Transaction } from "sequelize";
import { STOCK_MAX, StockReason } from "../constant/stock";
import newSequelize from "../infra/sequelize";
import "../model/association";
import type { InventoryRow, StockMovementRow } from "../model/association";
import Inventory from "../model/inventory";
import MenuItem from "../model/menu-item";
import Outlet from "../model/outlet";
import Sale from "../model/sale";
import StockMovement from "../model/stock-movement";
import User from "../model/user";
import { ListQuery, Rows } from "../service/page";
import { AssignmentKey } from "./assignment";
import { insertUnlessTaken } from "./insert";
import { assignmentOfStock, menuItemOfStock } from "./stock-includes";

// Stock of one item at one outlet
export interface StockRecord {
    // The menu item's public id
    menuItemId: string;
    sku: string;
    name: string;
    quantity: number;
    // Switched on at the outlet and active at head office
    isSellable: boolean;
    updatedAt: Date;
}

export interface MovementRecord {
    publicId: string;
    delta: number;
    quantityAfter: number;
    reason: StockReason;
    userName: string | null;
    note: string | null;
    createdAt: Date;
    // Both set only for a movement caused by a sale
    receiptNo: number | null;
    outletCode: string | null;
}

// Internal integer ids
export interface NewMovement extends AssignmentKey {
    delta: number;
    quantityAfter: number;
    reason: StockReason;
    userId: number | null;
    note: string | null;
    // The client's retry key
    idempotencyKey: string;
}

// A saved manual change, with what a retry must match
export interface KeyedMovementRecord extends MovementRecord {
    menuItemId: number;
    userId: number | null;
}

export interface NewSaleMovement extends AssignmentKey {
    delta: number;
    quantityAfter: number;
    userId: number;
    saleId: number;
}

export interface LowStockRecord {
    // Public ids
    outletId: string;
    outletCode: string;
    outletName: string;
    menuItemId: string;
    sku: string;
    name: string;
    quantity: number;
}

export interface InventoryRepoInterface {
    findOne(key: AssignmentKey, transaction?: Transaction): Promise<StockRecord | null>;
    listByOutlet(outletId: number, query: ListQuery): Promise<Rows<StockRecord>>;
    lock(key: AssignmentKey, transaction: Transaction): Promise<void>;
    changeQuantity(key: AssignmentKey, delta: number, transaction: Transaction): Promise<number | null>;
    findByRetryKey(
        outletId: number,
        idempotencyKey: string,
        transaction: Transaction
    ): Promise<KeyedMovementRecord | null>;
    addMovement(movement: NewMovement, transaction: Transaction): Promise<MovementRecord | null>;
    addSaleMovements(movements: NewSaleMovement[], transaction: Transaction): Promise<void>;
    listMovements(key: AssignmentKey, query: ListQuery): Promise<Rows<MovementRecord>>;
    listLowStock(threshold: number, query: ListQuery): Promise<Rows<LowStockRecord>>;
}

// A query on Inventory with its item and its assignment
const toStock = ({ menuItem: item, assignment, quantity, updatedAt }: InventoryRow): StockRecord => ({
    menuItemId: item.publicId,
    sku: item.sku,
    name: item.name,
    quantity,
    isSellable: assignment.isAvailable && item.isActive,
    updatedAt: updatedAt!,
});

// Who made a change
const USER_NAME = { model: User, as: "user", attributes: ["fullName"] };

const toMovement = (movement: StockMovementRow): MovementRecord => ({
    publicId: movement.publicId,
    delta: movement.delta,
    quantityAfter: movement.quantityAfter,
    reason: movement.reason,
    note: movement.note,
    createdAt: movement.createdAt!,
    userName: movement.user?.fullName ?? null,
    receiptNo: movement.sale?.receiptNo ?? null,
    outletCode: movement.sale?.outlet?.code ?? null,
});

export class InventoryRepo implements InventoryRepoInterface {
    public async findOne(key: AssignmentKey, transaction?: Transaction): Promise<StockRecord | null> {
        const stock = await Inventory.findOne({
            where: { ...key },
            include: [menuItemOfStock(), assignmentOfStock()],
            transaction,
        });
        return stock ? toStock(stock as InventoryRow) : null;
    }

    public async listByOutlet(outletId: number, { search, offset, limit }: ListQuery): Promise<Rows<StockRecord>> {
        const { rows, count } = await Inventory.findAndCountAll({
            where: { outletId },
            include: [menuItemOfStock({ search }), assignmentOfStock()],
            order: [
                [{ model: MenuItem, as: "menuItem" }, "name", "ASC"],
                [{ model: MenuItem, as: "menuItem" }, "id", "ASC"],
            ],
            offset,
            limit,
        });
        return { rows: (rows as InventoryRow[]).map(toStock), total: count };
    }

    // Holds the stock row until the transaction ends: other changes of this item wait their turn
    public async lock(key: AssignmentKey, transaction: Transaction): Promise<void> {
        await Inventory.findOne({
            attributes: ["quantity"],
            where: { ...key },
            lock: Transaction.LOCK.NO_KEY_UPDATE,
            transaction,
        });
    }

    // The one safe way to change stock: check and write in a single UPDATE, so two changes at the same
    // moment can never take the quantity out of bounds. null: refused, nothing changed.
    // The row stays locked until the transaction ends.
    public async changeQuantity(key: AssignmentKey, delta: number, transaction: Transaction): Promise<number | null> {
        const [, changed] = await Inventory.update(
            { quantity: literal(`quantity + ${newSequelize().escape(delta)}`), updatedAt: literal("now()") },
            {
                // The same as: quantity + delta BETWEEN 0 AND STOCK_MAX
                where: { ...key, quantity: { [Op.between]: [-delta, STOCK_MAX - delta] } },
                returning: true,
                transaction,
            }
        );
        return changed[0]?.quantity ?? null;
    }

    public async findByRetryKey(
        outletId: number,
        idempotencyKey: string,
        transaction: Transaction
    ): Promise<KeyedMovementRecord | null> {
        const movement = await StockMovement.findOne({
            where: { outletId, idempotencyKey },
            include: [USER_NAME],
            transaction,
        });
        return movement ? { ...toMovement(movement), menuItemId: movement.menuItemId, userId: movement.userId } : null;
    }

    // null: the retry key is already taken, nothing was written
    public async addMovement(movement: NewMovement, transaction: Transaction): Promise<MovementRecord | null> {
        const created = await insertUnlessTaken(() =>
            StockMovement.create({ ...movement }, { transaction, ignoreDuplicates: true })
        );
        if (!created) {
            return null;
        }
        const user =
            movement.userId === null
                ? null
                : await User.findByPk(movement.userId, { attributes: ["fullName"], transaction });
        return { ...toMovement(created), userName: user?.fullName ?? null };
    }

    public async addSaleMovements(movements: NewSaleMovement[], transaction: Transaction): Promise<void> {
        await StockMovement.bulkCreate(
            movements.map((movement) => ({ ...movement, reason: StockReason.SALE })),
            { transaction }
        );
    }

    // Newest first. Ids are given while the stock row is locked, so they follow the order of the changes.
    public async listMovements(key: AssignmentKey, { offset, limit }: ListQuery): Promise<Rows<MovementRecord>> {
        const { rows, count } = await StockMovement.findAndCountAll({
            where: { ...key },
            include: [
                USER_NAME,
                {
                    model: Sale,
                    as: "sale",
                    attributes: ["receiptNo"],
                    include: [{ model: Outlet, as: "outlet", attributes: ["code"] }],
                },
            ],
            order: [["id", "DESC"]],
            offset,
            limit,
        });
        return { rows: (rows as StockMovementRow[]).map(toMovement), total: count };
    }

    // Only what can be sold: an open outlet, with the item switched on there and active at head office
    public async listLowStock(threshold: number, { offset, limit }: ListQuery): Promise<Rows<LowStockRecord>> {
        const { rows, count } = await Inventory.findAndCountAll({
            where: { quantity: { [Op.lte]: threshold } },
            include: [
                { model: Outlet, as: "outlet", required: true, where: { isActive: true } },
                menuItemOfStock({ onlyActive: true }),
                assignmentOfStock({ onlyAvailable: true }),
            ],
            order: [
                ["quantity", "ASC"],
                [{ model: Outlet, as: "outlet" }, "code", "ASC"],
                [{ model: MenuItem, as: "menuItem" }, "name", "ASC"],
                [{ model: MenuItem, as: "menuItem" }, "id", "ASC"],
            ],
            offset,
            limit,
        });
        return {
            rows: (rows as InventoryRow[]).map(({ outlet, menuItem, quantity }) => ({
                outletId: outlet!.publicId,
                outletCode: outlet!.code,
                outletName: outlet!.name,
                menuItemId: menuItem.publicId,
                sku: menuItem.sku,
                name: menuItem.name,
                quantity,
            })),
            total: count,
        };
    }
}

export const newInventoryRepo = async (): Promise<InventoryRepoInterface> => {
    return new InventoryRepo();
};
