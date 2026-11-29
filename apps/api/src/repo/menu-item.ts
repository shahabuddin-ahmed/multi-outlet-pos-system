import { col, fn, Op, where as sqlWhere, WhereOptions } from "sequelize";
import MenuItem, { MenuItemInterface } from "../model/menu-item";
import { ListQuery, Rows } from "../service/page";
import { containsPattern } from "../utils/utility";

// A saved row: the database has filled every field
export type MenuItemRecord = Required<MenuItemInterface>;

export type NewMenuItem = Pick<MenuItemRecord, "sku" | "name" | "basePriceCents" | "isActive">;
// The SKU is not here: it identifies the item on receipts, so it never changes
export type MenuItemChanges = Partial<Pick<MenuItemRecord, "name" | "basePriceCents" | "isActive">>;

export interface MenuItemRepoInterface {
    create(item: NewMenuItem): Promise<MenuItemRecord>;
    findByPublicId(publicId: string): Promise<MenuItemRecord | null>;
    findBySku(sku: string): Promise<MenuItemRecord | null>;
    list(query: ListQuery): Promise<Rows<MenuItemRecord>>;
    update(publicId: string, changes: MenuItemChanges): Promise<MenuItemRecord | null>;
}

export class MenuItemRepo implements MenuItemRepoInterface {
    public async create(item: NewMenuItem): Promise<MenuItemRecord> {
        const created = await MenuItem.create(item);
        return created.get({ plain: true }) as MenuItemRecord;
    }

    public async findByPublicId(publicId: string): Promise<MenuItemRecord | null> {
        const item = await MenuItem.findOne({ where: { publicId } });
        return item ? (item.get({ plain: true }) as MenuItemRecord) : null;
    }

    // Ignores upper and lower case, like the unique index on lower(sku)
    public async findBySku(sku: string): Promise<MenuItemRecord | null> {
        const item = await MenuItem.findOne({ where: sqlWhere(fn("lower", col("sku")), sku.toLowerCase()) });
        return item ? (item.get({ plain: true }) as MenuItemRecord) : null;
    }

    public async list({ search, offset, limit }: ListQuery): Promise<Rows<MenuItemRecord>> {
        const where: WhereOptions<MenuItemInterface> = search
            ? {
                  [Op.or]: [
                      { sku: { [Op.iLike]: containsPattern(search) } },
                      { name: { [Op.iLike]: containsPattern(search) } },
                  ],
              }
            : {};
        const { rows, count } = await MenuItem.findAndCountAll({
            where,
            offset,
            limit,
            // id breaks ties, so pages never repeat or skip rows
            order: [
                ["name", "ASC"],
                ["id", "ASC"],
            ],
        });
        return { rows: rows.map((item) => item.get({ plain: true }) as MenuItemRecord), total: count };
    }

    public async update(publicId: string, changes: MenuItemChanges): Promise<MenuItemRecord | null> {
        const item = await MenuItem.findOne({ where: { publicId } });
        if (!item) {
            return null;
        }
        const updated = await item.update(changes);
        return updated.get({ plain: true }) as MenuItemRecord;
    }
}

export const newMenuItemRepo = async (): Promise<MenuItemRepoInterface> => {
    return new MenuItemRepo();
};
