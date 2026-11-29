import { Model, DataTypes } from "sequelize";
import newSequelize from "../infra/sequelize";

export interface OutletReceiptCounterInterface {
    outletId: number;
    lastNumber?: number;
    updatedAt?: Date;
}

class OutletReceiptCounter extends Model<OutletReceiptCounterInterface> implements OutletReceiptCounterInterface {
    public outletId!: number;
    public lastNumber!: number;
    public readonly updatedAt?: Date;
}

OutletReceiptCounter.init(
    {
        outletId: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            allowNull: false,
        },
        lastNumber: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
        updatedAt: {
            type: DataTypes.DATE,
        },
    },
    {
        tableName: "outlet_receipt_counters",
        freezeTableName: true,
        // The database writes the times (see the migration)
        timestamps: false,
        underscored: true,
        sequelize: newSequelize(),
        modelName: "outlet_receipt_counters",
    }
);

export default OutletReceiptCounter;
