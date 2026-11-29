import { Model, DataTypes } from "sequelize";
import newSequelize from "../infra/sequelize";
import { REQUEST_HASH_LENGTH } from "../constant/sale";

export interface SaleClaimInterface {
    outletId: number;
    idempotencyKey: string;
    requestHash: string;
    userId: number;
    saleId?: number | null;
    createdAt?: Date;
}

class SaleClaim extends Model<SaleClaimInterface> implements SaleClaimInterface {
    public outletId!: number;
    public idempotencyKey!: string;
    public requestHash!: string;
    public userId!: number;
    public saleId!: number | null;
    public readonly createdAt?: Date;
}

SaleClaim.init(
    {
        outletId: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            allowNull: false,
        },
        idempotencyKey: {
            type: DataTypes.UUID,
            primaryKey: true,
            allowNull: false,
        },
        requestHash: {
            type: new DataTypes.CHAR(REQUEST_HASH_LENGTH),
            allowNull: false,
        },
        userId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        saleId: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },
        createdAt: {
            type: DataTypes.DATE,
        },
    },
    {
        tableName: "sale_idempotency",
        freezeTableName: true,
        // The database writes the times (see the migration)
        timestamps: false,
        underscored: true,
        sequelize: newSequelize(),
        modelName: "sale_idempotency",
    }
);

export default SaleClaim;
