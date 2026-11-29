import { Transaction } from "sequelize";
import SaleClaim from "../model/sale-claim";
import { insertUnlessTaken } from "./insert";

export interface ClaimKey {
    outletId: number;
    idempotencyKey: string;
}

export interface Claim {
    requestHash: string;
    userId: number;
    saleId: number;
}

export interface SaleClaimRepoInterface {
    claim(key: ClaimKey, claim: Omit<Claim, "saleId">, transaction: Transaction): Promise<boolean>;
    find(key: ClaimKey, transaction: Transaction): Promise<Claim | null>;
    attachSale(key: ClaimKey, saleId: number, transaction: Transaction): Promise<void>;
}

export class SaleClaimRepo implements SaleClaimRepoInterface {
    // True when this request owns the key. While another request holds the same key and has not finished,
    // this insert waits: it then gets nothing if that one committed, or the key if it rolled back.
    public async claim(
        key: ClaimKey,
        { requestHash, userId }: Omit<Claim, "saleId">,
        transaction: Transaction
    ): Promise<boolean> {
        const claimed = await insertUnlessTaken(() =>
            SaleClaim.create({ ...key, requestHash, userId }, { transaction, ignoreDuplicates: true })
        );
        return claimed !== null;
    }

    public async find(key: ClaimKey, transaction: Transaction): Promise<Claim | null> {
        const claim = await SaleClaim.findOne({ where: { ...key }, transaction });
        // A committed claim always has its sale
        return claim ? { requestHash: claim.requestHash, userId: claim.userId, saleId: claim.saleId! } : null;
    }

    public async attachSale(key: ClaimKey, saleId: number, transaction: Transaction): Promise<void> {
        await SaleClaim.update({ saleId }, { where: { ...key }, transaction });
    }
}

export const newSaleClaimRepo = async (): Promise<SaleClaimRepoInterface> => {
    return new SaleClaimRepo();
};
