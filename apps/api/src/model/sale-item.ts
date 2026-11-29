import { Model, DataTypes } from "sequelize";
import newSequelize from "../infra/sequelize";
import { MENU_ITEM_LIMITS } from "../constant/catalog";

export interface SaleItemInterface {
    id?: number;
    saleId: number;
    outletId: number;
    menuItemId: number;
    itemName: string;
    sku: string;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
}

class SaleItem extends Model<SaleItemInterface> implements SaleItemInterface {
    public id?: number;
    public saleId!: number;
    public outletId!: number;
    public menuItemId!: number;
    public itemName!: string;
    public sku!: string;
    public quantity!: number;
    public unitPriceCents!: number;
    public lineTotalCents!: number;
}

SaleItem.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        saleId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        outletId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        menuItemId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        itemName: {
            type: new DataTypes.STRING(MENU_ITEM_LIMITS.NAME_MAX),
            allowNull: false,
        },
        sku: {
            type: new DataTypes.STRING(MENU_ITEM_LIMITS.SKU_MAX),
            allowNull: false,
        },
        quantity: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        unitPriceCents: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        lineTotalCents: {
            type: DataTypes.BIGINT,
            allowNull: false,
        },
    },
    {
        tableName: "sale_items",
        freezeTableName: true,
        // The table has no time columns
        timestamps: false,
        underscored: true,
        sequelize: newSequelize(),
        modelName: "sale_items",
    }
);

export default SaleItem;
