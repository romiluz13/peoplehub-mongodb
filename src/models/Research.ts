import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IResearch extends Document {
    personId?: string;
    linkedinUrl: string;
    personName: string;
    report: string;
    sources: Array<{ url: string; summary: string }>;
    metadata?: Record<string, unknown>;
    status: string;
    errorMessage?: string;
    createdAt: Date;
    updatedAt: Date;
}

const ResearchSchema: Schema = new Schema(
    {
        personId: { type: Schema.Types.ObjectId, ref: 'Person', index: true },
        linkedinUrl: { type: String, required: true, index: true },
        personName: { type: String, required: true },
        report: { type: String, required: true },
        sources: { type: Schema.Types.Mixed, required: true },
        metadata: { type: Schema.Types.Mixed },
        status: { type: String, required: true, index: true },
        errorMessage: { type: String },
    },
    {
        timestamps: true,
    }
);

const Research: Model<IResearch> =
    mongoose.models.Research || mongoose.model<IResearch>('Research', ResearchSchema);

export default Research;
