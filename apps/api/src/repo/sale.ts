import { col, fn, literal, Op, Transaction, WhereOptions } from "sequelize";
import { OrderType, PaymentMethod } from "../constant/sale";
import "../model/association";
import type { SaleItemRow, SaleRow } from "../model/association";
import MenuItem from "../model/menu-item";
import Outlet from "../model/outlet";
import OutletReceiptCounter from "../model/outlet-receipt-counter";
import Sale, { SaleInterface } from "../model/sale";
import SaleItem from "../model/sale-item";
import { ListQuery, Rows } from "../service/page";
import { ReceiptSnapshot } from "../service/receipt-snapshot";
import { dayRangeWhere } from "./day-range";

export type { ReceiptSnapshot };

export interface SaleItemRecord {
    // The menu item's public id
    menuItemId: string;
    name: string;
    sku: string;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
}

// Internal integer ids
export interface NewSale {
    outletId: number;
    userId: number;
    receiptNo: number;
    orderType: OrderType;
    tableLabel: string | null;
    subtotalCents: number;
    vatBps: number;
    vatCents: number;
    totalCents: number;
    paymentMethod: PaymentMethod;
    tenderedCents: number | null;
    paymentReference: string | null;
    snapshot: ReceiptSnapshot;
}

export interface NewSaleItem {
    menuItemId: number;
    name: string;
    sku: string;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
}

export interface SaleRecord extends NewSale {
    id: number;
    publicId: string;
    createdAt: Date;
    items: SaleItemRecord[];
}

// One row of the sales history
export interface SaleSummaryRecord {
    publicId: string;
    outletPublicId: string;
    receiptNo: number;
    orderType: OrderType;
    tableLabel: string | null;
    paymentMethod: PaymentMethod;
    totalCents: number;
    itemCount: number;
    snapshot: ReceiptSnapshot;
    createdAt: Date;
}

// Every given condition must hold
export interface SaleFilter {
    // The outlet that was asked for
    outletId?: number;
    // What the signed-in user is limited to
    visibleOutletId?: number;
    visibleUserId?: number;
    receiptNo?: number;
    outletCode?: string;
    // Calendar days (YYYY-MM-DD) in the given time zone, both included
    from?: string;
    to?: string;
    timezone: string;
}

export interface SaleRepoInterface {
    nextReceiptNumber(outletId: number, transaction: Transaction): Promise<number>;
    create(sale: NewSale, transaction: Transaction): Promise<number>;
    addItems(saleId: number, outletId: number, items: NewSaleItem[], transaction: Transaction): Promise<void>;
    findById(id: number, transaction?: Transaction): Promise<SaleRecord | null>;
    findByPublicId(publicId: string): Promise<SaleRecord | null>;
    list(filter: SaleFilter, query: ListQuery): Promise<Rows<SaleSummaryRecord>>;
}

// PostgreSQL returns BIGINT as text. The amounts here stay far below the largest exact JavaScript number.
const toNumber = (value: string | number): number => Number(value);

// Every condition that was given
const whereOf = (filter: SaleFilter): WhereOptions<SaleInterface> => {
    const { outletId, visibleOutletId, visibleUserId, receiptNo } = filter;
    const days = dayRangeWhere(filter);
    const conditions: WhereOptions<SaleInterface>[] = [
        // Both outlet conditions may be set, and a sale must meet each
        ...(outletId !== undefined ? [{ outletId }] : []),
        ...(visibleOutletId !== undefined ? [{ outletId: visibleOutletId }] : []),
        ...(visibleUserId !== undefined ? [{ userId: visibleUserId }] : []),
        ...(receiptNo !== undefined ? [{ receiptNo }] : []),
        ...(days ? [{ createdAt: days }] : []),
    ];
    return conditions.length > 0 ? { [Op.and]: conditions } : {};
};

// The number of items in each of these sales
const itemCountsOf = async (saleIds: number[]): Promise<Map<number, number>> => {
    if (saleIds.length === 0) {
        return new Map();
    }
    const sums = (await SaleItem.findAll({
        attributes: ["saleId", [fn("SUM", col("quantity")), "itemCount"]],
        where: { saleId: saleIds },
        group: ["sale_id"],
        raw: true,
    })) as unknown as { saleId: number; itemCount: string }[];
    return new Map(sums.map(({ saleId, itemCount }) => [saleId, toNumber(itemCount)]));
};

const toSaleRecord = (sale: Sale, lines: SaleItemRow[]): SaleRecord => ({
    id: sale.id!,
    publicId: sale.publicId,
    outletId: sale.outletId,
    userId: sale.userId,
    receiptNo: sale.receiptNo,
    orderType: sale.orderType,
    tableLabel: sale.tableLabel,
    subtotalCents: toNumber(sale.subtotalCents),
    vatBps: sale.vatBps,
    vatCents: toNumber(sale.vatCents),
    totalCents: toNumber(sale.totalCents),
    paymentMethod: sale.paymentMethod,
    tenderedCents: sale.tenderedCents === null ? null : toNumber(sale.tenderedCents),
    paymentReference: sale.paymentReference,
    snapshot: sale.receiptSnapshot,
    createdAt: sale.createdAt!,
    items: lines.map((line) => ({
        menuItemId: line.menuItem.publicId,
        name: line.itemName,
        sku: line.sku,
        quantity: line.quantity,
        unitPriceCents: line.unitPriceCents,
        lineTotalCents: toNumber(line.lineTotalCents),
    })),
});

export class SaleRepo implements SaleRepoInterface {
    // The update locks the outlet's counter until the transaction ends, so numbers have no gaps and no
    // repeats: a sale that fails gives its number back by rolling back. The read after it sees that number.
    public async nextReceiptNumber(outletId: number, transaction: Transaction): Promise<number> {
        await OutletReceiptCounter.update(
            { lastNumber: literal("last_number + 1"), updatedAt: literal("now()") },
            { where: { outletId }, transaction }
        );
        const counter = await OutletReceiptCounter.findOne({ where: { outletId }, transaction });
        return counter!.lastNumber;
    }

    public async create({ snapshot, ...sale }: NewSale, transaction: Transaction): Promise<number> {
        const created = await Sale.create({ ...sale, receiptSnapshot: snapshot }, { transaction });
        return created.id!;
    }

    public async addItems(
        saleId: number,
        outletId: number,
        items: NewSaleItem[],
        transaction: Transaction
    ): Promise<void> {
        await SaleItem.bulkCreate(
            items.map(({ menuItemId, name, sku, quantity, unitPriceCents, lineTotalCents }) => ({
                saleId,
                outletId,
                menuItemId,
                itemName: name,
                sku,
                quantity,
                unitPriceCents,
                lineTotalCents,
            })),
            { transaction }
        );
    }

    public async findById(id: number, transaction?: Transaction): Promise<SaleRecord | null> {
        return this.findWhere({ id }, transaction);
    }

    public async findByPublicId(publicId: string): Promise<SaleRecord | null> {
        return this.findWhere({ publicId });
    }

    public async list(filter: SaleFilter, { offset, limit }: ListQuery): Promise<Rows<SaleSummaryRecord>> {
        const { outletCode } = filter;
        const { rows, count } = await Sale.findAndCountAll({
            where: whereOf(filter),
            include: [
                {
                    model: Outlet,
                    as: "outlet",
                    required: true,
                    attributes: ["publicId"],
                    where: outletCode !== undefined ? { code: outletCode } : {},
                },
            ],
            order: [
                [col("sales.created_at"), "DESC"],
                ["id", "DESC"],
            ],
            offset,
            limit,
        });
        const sales = rows as SaleRow[];
        const itemCounts = await itemCountsOf(sales.map((sale) => sale.id!));

        return {
            rows: sales.map((sale) => ({
                publicId: sale.publicId,
                outletPublicId: sale.outlet.publicId,
                receiptNo: sale.receiptNo,
                orderType: sale.orderType,
                tableLabel: sale.tableLabel,
                paymentMethod: sale.paymentMethod,
                totalCents: toNumber(sale.totalCents),
                itemCount: itemCounts.get(sale.id!) ?? 0,
                snapshot: sale.receiptSnapshot,
                createdAt: sale.createdAt!,
            })),
            total: count,
        };
    }

    private async findWhere(where: WhereOptions<SaleInterface>, transaction?: Transaction): Promise<SaleRecord | null> {
        const sale = await Sale.findOne({ where, transaction });
        if (!sale) {
            return null;
        }

        // Lines in the order they were saved, which is the order the cashier added them
        const lines = await SaleItem.findAll({
            where: { saleId: sale.id! },
            include: [{ model: MenuItem, as: "menuItem", required: true, attributes: ["publicId"] }],
            order: [["id", "ASC"]],
            transaction,
        });
        return toSaleRecord(sale, lines as SaleItemRow[]);
    }
}

export const newSaleRepo = async (): Promise<SaleRepoInterface> => {
    return new SaleRepo();
};
