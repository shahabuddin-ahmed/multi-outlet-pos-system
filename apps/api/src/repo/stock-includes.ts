import { col, IncludeOptions, Op, where as sqlWhere, WhereOptions } from "sequelize";
import MenuItem from "../model/menu-item";
import OutletMenuItem from "../model/outlet-menu-item";
import { containsPattern } from "../utils/utility";

// The joins of a query on Inventory

// Stock belongs to the assignment of the same outlet AND item. An association joins on one column, so
// the include passes both as its "on". Inventory must be the queried model.
const ASSIGNMENT_OF_STOCK = {
    [Op.and]: [
        sqlWhere(col("assignment.outlet_id"), Op.eq, col("inventory.outlet_id")),
        sqlWhere(col("assignment.menu_item_id"), Op.eq, col("inventory.menu_item_id")),
    ],
};

interface ItemFilter {
    // Active at head office only
    onlyActive?: boolean;
    // Part of the name or the SKU
    search?: string;
}

export const menuItemOfStock = ({ onlyActive, search }: ItemFilter = {}): IncludeOptions => {
    const pattern = search ? containsPattern(search) : null;
    const where: WhereOptions = {
        ...(onlyActive ? { isActive: true } : {}),
        ...(pattern ? { [Op.or]: [{ name: { [Op.iLike]: pattern } }, { sku: { [Op.iLike]: pattern } }] } : {}),
    };
    return { model: MenuItem, as: "menuItem", required: true, where };
};

// onlyAvailable: switched on at the outlet only
export const assignmentOfStock = ({ onlyAvailable }: { onlyAvailable?: boolean } = {}): IncludeOptions => ({
    model: OutletMenuItem,
    as: "assignment",
    required: true,
    on: ASSIGNMENT_OF_STOCK,
    where: onlyAvailable ? { isAvailable: true } : {},
});
