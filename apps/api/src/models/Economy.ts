import mongoose, { Schema, type Document } from 'mongoose';
import type { CardRarity, CricketFormat } from '@wicket-royale/shared-types';

export interface IWallet extends Document {
  userId: mongoose.Types.ObjectId;
  balance: number;
  lifetimeEarned: number;
}

const walletSchema = new Schema<IWallet>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    balance: { type: Number, default: 500, min: 0 },
    lifetimeEarned: { type: Number, default: 500, min: 0 },
  },
  { timestamps: true, collection: 'wallets' }
);

export const WalletModel = mongoose.model<IWallet>('Wallet', walletSchema);

export interface IWalletTransaction extends Document {
  userId: mongoose.Types.ObjectId;
  amount: number;
  type: 'CREDIT' | 'DEBIT' | 'REWARD' | 'PACK_PURCHASE' | 'ADMIN_ADJUSTMENT' | 'REVERSAL';
  referenceId: string;
  description: string;
  idempotencyKey: string;
  createdAt: Date;
}

const walletTransactionSchema = new Schema<IWalletTransaction>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true },
    type: {
      type: String,
      enum: ['CREDIT', 'DEBIT', 'REWARD', 'PACK_PURCHASE', 'ADMIN_ADJUSTMENT', 'REVERSAL'],
      required: true,
    },
    referenceId: { type: String, required: true },
    description: { type: String, required: true },
    idempotencyKey: { type: String, required: true, unique: true },
  },
  { timestamps: true, collection: 'wallet_transactions' }
);

export const WalletTransactionModel = mongoose.model<IWalletTransaction>(
  'WalletTransaction',
  walletTransactionSchema
);

export interface IUserCollectionItem extends Document {
  userId: mongoose.Types.ObjectId;
  cardId: mongoose.Types.ObjectId;
  quantity: number;
  favourite: boolean;
  acquiredAt: Date;
}

const userCollectionSchema = new Schema<IUserCollectionItem>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    cardId: { type: Schema.Types.ObjectId, ref: 'Card', required: true },
    quantity: { type: Number, default: 1, min: 1 },
    favourite: { type: Boolean, default: false },
    acquiredAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true, collection: 'user_collections' }
);
userCollectionSchema.index({ userId: 1, cardId: 1 }, { unique: true });

export const UserCollectionModel = mongoose.model<IUserCollectionItem>(
  'UserCollection',
  userCollectionSchema
);

export interface IDeck extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  format: CricketFormat;
  cardIds: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const deckSchema = new Schema<IDeck>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    format: { type: String, enum: ['TEST', 'ODI', 'T20I'], required: true },
    cardIds: [{ type: Schema.Types.ObjectId, ref: 'Card', required: true }],
  },
  { timestamps: true, collection: 'decks' }
);

export const DeckModel = mongoose.model<IDeck>('Deck', deckSchema);

export interface ICardPack extends Document {
  slug: string;
  name: string;
  category: string;
  description: string;
  costCoins: number;
  cardsPerPack: number;
  probabilities: Record<CardRarity, number>;
  filterCountry: string | null;
  filterFormat: CricketFormat | null;
  active: boolean;
}

const cardPackSchema = new Schema<ICardPack>(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    description: { type: String, required: true },
    costCoins: { type: Number, required: true, min: 0 },
    cardsPerPack: { type: Number, default: 5, min: 1, max: 10 },
    probabilities: {
      COMMON: { type: Number, default: 50 },
      RARE: { type: Number, default: 25 },
      EPIC: { type: Number, default: 15 },
      LEGENDARY: { type: Number, default: 8 },
      MYTHIC: { type: Number, default: 2 },
    },
    filterCountry: { type: String, default: null },
    filterFormat: { type: String, default: null },
    active: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'card_packs' }
);

export const CardPackModel = mongoose.model<ICardPack>('CardPack', cardPackSchema);

export interface IPackOpening extends Document {
  userId: mongoose.Types.ObjectId;
  packId: mongoose.Types.ObjectId;
  packName: string;
  costCoins: number;
  cardIds: mongoose.Types.ObjectId[];
  idempotencyKey: string;
  createdAt: Date;
}

const packOpeningSchema = new Schema<IPackOpening>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    packId: { type: Schema.Types.ObjectId, ref: 'CardPack', required: true },
    packName: { type: String, required: true },
    costCoins: { type: Number, required: true },
    cardIds: [{ type: Schema.Types.ObjectId, ref: 'Card' }],
    idempotencyKey: { type: String, required: true, unique: true },
  },
  { timestamps: true, collection: 'pack_openings' }
);

export const PackOpeningModel = mongoose.model<IPackOpening>('PackOpening', packOpeningSchema);

