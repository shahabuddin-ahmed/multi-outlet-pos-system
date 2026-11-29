import { Op, Transaction, WhereOptions } from "sequelize";
import Outlet, { OutletInterface } from "../model/outlet";
import OutletReceiptCounter from "../model/outlet-receipt-counter";
import { ListQuery, Rows } from "../service/page";
import { containsPattern } from "../utils/utility";

// A saved row: the database has filled every field
export type OutletRecord = Required<OutletInterface>;

export type NewOutlet = Pick<OutletRecord, "code" | "name" | "address" | "phone" | "isActive">;
// The code is not here: it is printed on receipts, so it never changes
export type OutletChanges = Partial<Pick<OutletRecord, "name" | "address" | "phone" | "isActive">>;

export interface OutletRepoInterface {
    create(outlet: NewOutlet, transaction: Transaction): Promise<OutletRecord>;
    createReceiptCounter(outletId: number, transaction: Transaction): Promise<void>;
    findByPublicId(publicId: string): Promise<OutletRecord | null>;
    findByCode(code: string): Promise<OutletRecord | null>;
    list(query: ListQuery): Promise<Rows<OutletRecord>>;
    update(publicId: string, changes: OutletChanges): Promise<OutletRecord | null>;
}

export class OutletRepo implements OutletRepoInterface {
    public async create(outlet: NewOutlet, transaction: Transaction): Promise<OutletRecord> {
        const created = await Outlet.create(outlet, { transaction });
        return created.get({ plain: true }) as OutletRecord;
    }

    public async createReceiptCounter(outletId: number, transaction: Transaction): Promise<void> {
        await OutletReceiptCounter.create({ outletId }, { transaction });
    }

    public async findByPublicId(publicId: string): Promise<OutletRecord | null> {
        const outlet = await Outlet.findOne({ where: { publicId } });
        return outlet ? (outlet.get({ plain: true }) as OutletRecord) : null;
    }

    public async findByCode(code: string): Promise<OutletRecord | null> {
        const outlet = await Outlet.findOne({ where: { code } });
        return outlet ? (outlet.get({ plain: true }) as OutletRecord) : null;
    }

    public async list({ search, offset, limit }: ListQuery): Promise<Rows<OutletRecord>> {
        const where: WhereOptions<OutletInterface> = search
            ? {
                  [Op.or]: [
                      { code: { [Op.iLike]: containsPattern(search) } },
                      { name: { [Op.iLike]: containsPattern(search) } },
                  ],
              }
            : {};
        const { rows, count } = await Outlet.findAndCountAll({ where, offset, limit, order: [["code", "ASC"]] });
        return { rows: rows.map((outlet) => outlet.get({ plain: true }) as OutletRecord), total: count };
    }

    public async update(publicId: string, changes: OutletChanges): Promise<OutletRecord | null> {
        const outlet = await Outlet.findOne({ where: { publicId } });
        if (!outlet) {
            return null;
        }
        const updated = await outlet.update(changes);
        return updated.get({ plain: true }) as OutletRecord;
    }
}

export const newOutletRepo = async (): Promise<OutletRepoInterface> => {
    return new OutletRepo();
};
