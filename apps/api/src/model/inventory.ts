import { Model, DataTypes } from "sequelize";
import newSequelize from "../infra/sequelize";

export interface InventoryInterface {
    id?: number;
    outletId: number;
    menuItemId: number;
    quantity?: number;
    updatedAt?: Date;
}

class Inventory extends Model<InventoryInterface> implements InventoryInterface {
    public id?: number;
    public outletId!: number;
    public menuItemId!: number;
    public quantity!: number;
    public readonly updatedAt?: Date;
}

Inventory.init(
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
        quantity: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
        updatedAt: {
            type: DataTypes.DATE,
        },
    },
    {
        tableName: "inventory",
        freezeTableName: true,
        // The database writes the times (see the migration)
        timestamps: false,
        underscored: true,
        sequelize: newSequelize(),
        modelName: "inventory",
    }
);

export default Inventory;
