import { Model, DataTypes } from "sequelize";
import newSequelize from "../infra/sequelize";
import { OrderType, PaymentMethod, SALE_LIMITS } from "../constant/sale";
import { ReceiptSnapshot } from "../service/receipt-snapshot";

export interface SaleInterface {
    id?: number;
    publicId?: string;
    outletId: number;
    userId: number;
    receiptNo: number;
    orderType: OrderType;
    tableLabel: string | null;
    subtotalCents: number;
    vatBps: number;
    vatCents: number;
    totalCents: number;
    paymentMethod: PaymentMethod;
    tenderedCents: number | null;
    paymentReference: string | null;
    receiptSnapshot: ReceiptSnapshot;
    createdAt?: Date;
}

class Sale extends Model<SaleInterface> implements SaleInterface {
    public id?: number;
    public publicId!: string;
    public outletId!: number;
    public userId!: number;
    public receiptNo!: number;
    public orderType!: OrderType;
    public tableLabel!: string | null;
    public subtotalCents!: number;
    public vatBps!: number;
    public vatCents!: number;
    public totalCents!: number;
    public paymentMethod!: PaymentMethod;
    public tenderedCents!: number | null;
    public paymentReference!: string | null;
    public receiptSnapshot!: ReceiptSnapshot;
    public readonly createdAt?: Date;
}

Sale.init(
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
        userId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        receiptNo: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        orderType: {
            type: new DataTypes.STRING(SALE_LIMITS.ORDER_TYPE_MAX),
            allowNull: false,
        },
        tableLabel: {
            type: new DataTypes.STRING(SALE_LIMITS.TABLE_MAX),
            allowNull: true,
        },
        subtotalCents: {
            type: DataTypes.BIGINT,
            allowNull: false,
        },
        vatBps: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        vatCents: {
            type: DataTypes.BIGINT,
            allowNull: false,
        },
        totalCents: {
            type: DataTypes.BIGINT,
            allowNull: false,
        },
        paymentMethod: {
            type: new DataTypes.STRING(SALE_LIMITS.PAYMENT_METHOD_MAX),
            allowNull: false,
        },
        tenderedCents: {
            type: DataTypes.BIGINT,
            allowNull: true,
        },
        paymentReference: {
            type: new DataTypes.STRING(SALE_LIMITS.REFERENCE_MAX),
            allowNull: true,
        },
        receiptSnapshot: {
            type: DataTypes.JSONB,
            allowNull: false,
        },
        createdAt: {
            type: DataTypes.DATE,
        },
    },
    {
        tableName: "sales",
        freezeTableName: true,
        // The database writes the times (see the migration)
        timestamps: false,
        underscored: true,
        sequelize: newSequelize(),
        modelName: "sales",
    }
);

export default Sale;
