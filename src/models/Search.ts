import mongoose, { Schema, Document, Model } from 'mongoose';
import { ProfileSummary } from '@/types/linkedin';

export interface ISearch extends Document {
    query: string;
    results: ProfileSummary[];
    resultCount: number;
    createdAt: Date;
}

const SearchSchema: Schema = new Schema(
    {
        query: { type: String, required: true, index: true },
        results: { type: Schema.Types.Mixed, required: true },
        resultCount: { type: Number, required: true },
    },
    {
        timestamps: { createdAt: true, updatedAt: false },
    }
);

const Search: Model<ISearch> =
    mongoose.models.Search || mongoose.model<ISearch>('Search', SearchSchema);

export default Search;
