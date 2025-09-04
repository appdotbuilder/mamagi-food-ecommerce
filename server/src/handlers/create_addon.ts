import { type CreateAddonInput, type Addon } from '../schema';

export async function createAddon(input: CreateAddonInput): Promise<Addon> {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is creating a new addon (e.g., extra sauce) and persisting it in the database.
    return Promise.resolve({
        id: 0, // Placeholder ID
        name: input.name,
        price: input.price,
        is_active: input.is_active,
        created_at: new Date()
    } as Addon);
}