import Inventory from "./inventory";
import MenuItem from "./menu-item";
import Outlet from "./outlet";
import OutletMenuItem from "./outlet-menu-item";
import Sale from "./sale";
import SaleItem from "./sale-item";
import StockMovement from "./stock-movement";
import User from "./user";

// The relations between the models. The foreign keys are in the migrations, so Sequelize adds none.
// A repository that uses "include" imports this file.

User.belongsTo(Outlet, { as: "outlet", foreignKey: "outletId", constraints: false });

OutletMenuItem.belongsTo(MenuItem, { as: "menuItem", foreignKey: "menuItemId", constraints: false });

Inventory.belongsTo(Outlet, { as: "outlet", foreignKey: "outletId", constraints: false });
Inventory.belongsTo(MenuItem, { as: "menuItem", foreignKey: "menuItemId", constraints: false });
// Joins on two columns: a query that includes it passes ASSIGNMENT_OF_STOCK as "on"
Inventory.belongsTo(OutletMenuItem, {
    as: "assignment",
    foreignKey: "menuItemId",
    targetKey: "menuItemId",
    constraints: false,
});

StockMovement.belongsTo(User, { as: "user", foreignKey: "userId", constraints: false });
StockMovement.belongsTo(Sale, { as: "sale", foreignKey: "saleId", constraints: false });

Sale.belongsTo(Outlet, { as: "outlet", foreignKey: "outletId", constraints: false });
SaleItem.belongsTo(MenuItem, { as: "menuItem", foreignKey: "menuItemId", constraints: false });

// A row read together with its relations
export type UserRow = User & { outlet?: Outlet | null };
export type OutletMenuItemRow = OutletMenuItem & { menuItem: MenuItem };
export type InventoryRow = Inventory & { menuItem: MenuItem; assignment: OutletMenuItem; outlet?: Outlet };
export type SaleRow = Sale & { outlet: Outlet };
export type SaleItemRow = SaleItem & { menuItem: MenuItem };
export type StockMovementRow = StockMovement & { user?: User | null; sale?: SaleRow | null };
