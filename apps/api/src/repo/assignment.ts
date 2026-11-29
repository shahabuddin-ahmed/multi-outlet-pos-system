import { literal, Transaction } from "sequelize";
import "../model/association";
import type { InventoryRow, OutletMenuItemRow } from "../model/association";
import Inventory from "../model/inventory";
import MenuItem from "../model/menu-item";
import OutletMenuItem from "../model/outlet-menu-item";
import { ListQuery, Rows } from "../service/page";
import { insertUnlessTaken } from "./insert";
import { assignmentOfStock, menuItemOfStock } from "./stock-includes";

// One line of an outlet's menu: the assignment, its item and its stock
export interface AssignmentRecord {
    // The menu item's public id
    menuItemId: string;
    sku: string;
    name: string;
    basePriceCents: number;
    priceOverrideCents: number | null;
    isAvailable: boolean;
    itemIsActive: boolean;
    quantity: number;
}

// Internal integer ids
export interface AssignmentKey {
    outletId: number;
    menuItemId: number;
}

export interface AssignmentInput {
    priceOverrideCents: number | null;
    isAvailable: boolean;
}

// What a sale needs to know about an item at the outlet, including its internal id
export interface SaleItemSource {
    id: number;
    publicId: string;
    sku: string;
    name: string;
    basePriceCents: number;
    priceOverrideCents: number | null;
    isAvailable: boolean;
    itemIsActive: boolean;
}

export interface AssignmentRepoInterface {
    findForSale(outletId: number, itemPublicIds: string[], transaction: Transaction): Promise<SaleItemSource[]>;
    insertIfMissing(key: AssignmentKey, input: AssignmentInput, transaction: Transaction): Promise<boolean>;
    update(key: AssignmentKey, input: AssignmentInput, transaction: Transaction): Promise<void>;
    ensureStockRow(key: AssignmentKey, transaction: Transaction): Promise<void>;
    findOne(key: AssignmentKey, transaction: Transaction): Promise<AssignmentRecord | null>;
    listByOutlet(outletId: number, query: ListQuery): Promise<Rows<AssignmentRecord>>;
    listSellable(outletId: number, query: ListQuery): Promise<Rows<AssignmentRecord>>;
}

// A query on Inventory with its item and its assignment
const toRecord = ({ menuItem: item, assignment, quantity }: InventoryRow): AssignmentRecord => {
    return {
        menuItemId: item.publicId,
        sku: item.sku,
        name: item.name,
        basePriceCents: item.basePriceCents,
        priceOverrideCents: assignment.priceOverrideCents,
        isAvailable: assignment.isAvailable,
        itemIsActive: item.isActive,
        quantity,
    };
};

export class AssignmentRepo implements AssignmentRepoInterface {
    // Only the items assigned to this outlet come back; the caller decides which of them can be sold
    public async findForSale(
        outletId: number,
        itemPublicIds: string[],
        transaction: Transaction
    ): Promise<SaleItemSource[]> {
        const assignments = (await OutletMenuItem.findAll({
            where: { outletId },
            include: [{ model: MenuItem, as: "menuItem", required: true, where: { publicId: itemPublicIds } }],
            transaction,
        })) as OutletMenuItemRow[];
        return assignments.map(({ menuItem, priceOverrideCents, isAvailable }) => ({
            id: menuItem.id!,
            publicId: menuItem.publicId,
            sku: menuItem.sku,
            name: menuItem.name,
            basePriceCents: menuItem.basePriceCents,
            priceOverrideCents,
            isAvailable,
            itemIsActive: menuItem.isActive,
        }));
    }

    // True when this call created the row. A second request for the same pair waits here until the first
    // one commits, then inserts nothing.
    public async insertIfMissing(
        key: AssignmentKey,
        input: AssignmentInput,
        transaction: Transaction
    ): Promise<boolean> {
        const created = await insertUnlessTaken(() =>
            OutletMenuItem.create({ ...key, ...input }, { transaction, ignoreDuplicates: true })
        );
        return created !== null;
    }

    public async update(
        key: AssignmentKey,
        { priceOverrideCents, isAvailable }: AssignmentInput,
        transaction: Transaction
    ): Promise<void> {
        await OutletMenuItem.update(
            { priceOverrideCents, isAvailable, updatedAt: literal("now()") },
            { where: { ...key }, transaction }
        );
    }

    // A new assignment starts with stock 0; an existing stock row is left alone
    public async ensureStockRow({ outletId, menuItemId }: AssignmentKey, transaction: Transaction): Promise<void> {
        await Inventory.bulkCreate([{ outletId, menuItemId }], { ignoreDuplicates: true, transaction });
    }

    public async findOne(key: AssignmentKey, transaction: Transaction): Promise<AssignmentRecord | null> {
        const stock = await Inventory.findOne({
            where: { ...key },
            include: [menuItemOfStock(), assignmentOfStock()],
            transaction,
        });
        return stock ? toRecord(stock as InventoryRow) : null;
    }

    public async listByOutlet(outletId: number, query: ListQuery): Promise<Rows<AssignmentRecord>> {
        return this.list(outletId, query, false);
    }

    // Switched on at this outlet and active at head office
    public async listSellable(outletId: number, query: ListQuery): Promise<Rows<AssignmentRecord>> {
        return this.list(outletId, query, true);
    }

    private async list(
        outletId: number,
        { search, offset, limit }: ListQuery,
        sellableOnly: boolean
    ): Promise<Rows<AssignmentRecord>> {
        const { rows, count } = await Inventory.findAndCountAll({
            where: { outletId },
            include: [
                menuItemOfStock({ onlyActive: sellableOnly, search }),
                assignmentOfStock({ onlyAvailable: sellableOnly }),
            ],
            // id breaks ties, so pages never repeat or skip rows
            order: [
                [{ model: MenuItem, as: "menuItem" }, "name", "ASC"],
                [{ model: MenuItem, as: "menuItem" }, "id", "ASC"],
            ],
            offset,
            limit,
        });
        return { rows: (rows as InventoryRow[]).map(toRecord), total: count };
    }
}

export const newAssignmentRepo = async (): Promise<AssignmentRepoInterface> => {
    return new AssignmentRepo();
};
