import { Model, DataTypes } from "sequelize";
import newSequelize from "../infra/sequelize";

export interface OutletMenuItemInterface {
    id?: number;
    outletId: number;
    menuItemId: number;
    priceOverrideCents: number | null;
    isAvailable: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

class OutletMenuItem extends Model<OutletMenuItemInterface> implements OutletMenuItemInterface {
    public id?: number;
    public outletId!: number;
    public menuItemId!: number;
    public priceOverrideCents!: number | null;
    public isAvailable!: boolean;
    public readonly createdAt?: Date;
    public readonly updatedAt?: Date;
}

OutletMenuItem.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        outletId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        menuItemId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        priceOverrideCents: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },
        isAvailable: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
        },
        createdAt: {
            type: DataTypes.DATE,
        },
        updatedAt: {
            type: DataTypes.DATE,
        },
    },
    {
        tableName: "outlet_menu_items",
        freezeTableName: true,
        // The database writes the times (see the migration)
        timestamps: false,
        underscored: true,
        sequelize: newSequelize(),
        modelName: "outlet_menu_items",
    }
);

export default OutletMenuItem;
