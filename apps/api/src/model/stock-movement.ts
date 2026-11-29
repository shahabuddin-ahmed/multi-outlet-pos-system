import { Model, DataTypes } from "sequelize";
import newSequelize from "../infra/sequelize";
import { STOCK_NOTE_MAX, STOCK_REASON_MAX, StockReason } from "../constant/stock";

export interface StockMovementInterface {
    id?: number;
    publicId?: string;
    outletId: number;
    menuItemId: number;
    delta: number;
    quantityAfter: number;
    reason: StockReason;
    saleId?: number | null;
    userId: number | null;
    note?: string | null;
    idempotencyKey?: string | null;
    createdAt?: Date;
}

class StockMovement extends Model<StockMovementInterface> implements StockMovementInterface {
    public id?: number;
    public publicId!: string;
    public outletId!: number;
    public menuItemId!: number;
    public delta!: number;
    public quantityAfter!: number;
    public reason!: StockReason;
    public saleId!: number | null;
    public userId!: number | null;
    public note!: string | null;
    public idempotencyKey!: string | null;
    public readonly createdAt?: Date;
}

StockMovement.init(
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
        outletId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        menuItemId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        delta: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        quantityAfter: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        reason: {
            type: new DataTypes.STRING(STOCK_REASON_MAX),
            allowNull: false,
        },
        saleId: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },
        userId: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },
        note: {
            type: new DataTypes.STRING(STOCK_NOTE_MAX),
            allowNull: true,
        },
        idempotencyKey: {
            type: DataTypes.UUID,
            allowNull: true,
        },
        createdAt: {
            type: DataTypes.DATE,
        },
    },
    {
        tableName: "stock_movements",
        freezeTableName: true,
        // The database writes the times (see the migration)
        timestamps: false,
        underscored: true,
        sequelize: newSequelize(),
        modelName: "stock_movements",
    }
);

export default StockMovement;
