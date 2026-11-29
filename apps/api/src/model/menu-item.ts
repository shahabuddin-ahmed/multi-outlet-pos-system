import { Model, DataTypes } from "sequelize";
import newSequelize from "../infra/sequelize";
import { MENU_ITEM_LIMITS } from "../constant/catalog";

export interface MenuItemInterface {
    id?: number;
    publicId?: string;
    sku: string;
    name: string;
    basePriceCents: number;
    isActive?: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

class MenuItem extends Model<MenuItemInterface> implements MenuItemInterface {
    public id?: number;
    public publicId!: string;
    public sku!: string;
    public name!: string;
    public basePriceCents!: number;
    public isActive!: boolean;
    public readonly createdAt?: Date;
    public readonly updatedAt?: Date;
}

MenuItem.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        publicId: {
            type: DataTypes.UUID,
            allowNull: false,
            defaultValue: DataTypes.UUIDV4,
        },
        sku: {
            type: new DataTypes.STRING(MENU_ITEM_LIMITS.SKU_MAX),
            allowNull: false,
        },
        name: {
            type: new DataTypes.STRING(MENU_ITEM_LIMITS.NAME_MAX),
            allowNull: false,
        },
        basePriceCents: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
    },
    {
        tableName: "menu_items",
        freezeTableName: true,
        timestamps: true,
        underscored: true,
        sequelize: newSequelize(),
        modelName: "menu_items",
    }
);

export default MenuItem;
