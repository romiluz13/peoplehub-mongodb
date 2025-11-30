import mongoose, { Schema, Document, Model } from 'mongoose';
import { Experience, Education, Language } from '@/types/linkedin';

export interface IPerson extends Document {
    linkedinUrl: string;
    linkedinId: string;
    linkedinNumId?: string;
    firstName: string;
    lastName: string;
    fullName: string;
    headline?: string;
    about?: string;
    location?: string;
    city?: string;
    countryCode?: string;
    profilePicUrl?: string;
    bannerImage?: string;
    defaultAvatar: boolean;
    currentCompany?: string;
    currentCompanyId?: string;
    experience?: Experience[];
    education?: Education[];
    languages?: Language[];
    connections?: number;
    followers?: number;
    searchCount: number;
    lastViewed: Date;
    createdAt: Date;
    updatedAt: Date;
    memorializedAccount: boolean;
}

const PersonSchema: Schema = new Schema(
    {
        linkedinUrl: { type: String, required: true, unique: true },
        linkedinId: { type: String, required: true, unique: true },
        linkedinNumId: { type: String },
        firstName: { type: String, required: true },
        lastName: { type: String, required: true },
        fullName: { type: String, required: true, index: true },
        headline: { type: String },
        about: { type: String },
        location: { type: String, index: true },
        city: { type: String },
        countryCode: { type: String },
        profilePicUrl: { type: String },
        bannerImage: { type: String },
        defaultAvatar: { type: Boolean, default: false },
        currentCompany: { type: String, index: true },
        currentCompanyId: { type: String },
        experience: { type: Schema.Types.Mixed },
        education: { type: Schema.Types.Mixed },
        languages: { type: Schema.Types.Mixed },
        connections: { type: Number },
        followers: { type: Number },
        searchCount: { type: Number, default: 0 },
        lastViewed: { type: Date, default: Date.now, index: true },
        memorializedAccount: { type: Boolean, default: false },
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    }
);

// Indexes
PersonSchema.index({ firstName: 1, lastName: 1 });
PersonSchema.index({ updatedAt: 1 });

const Person: Model<IPerson> =
    mongoose.models.Person || mongoose.model<IPerson>('Person', PersonSchema);

export default Person;
