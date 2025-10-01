module lovis::lovis_profile {
    use std::string::String;
    use sui::clock::{Self as clock, Clock};
    use sui::event;
    use sui::object::{Self as object, UID};
    use sui::tx_context::{Self as tx_context, TxContext};
    use sui::transfer;

    const E_UNAUTHORIZED: u64 = 0;
    const E_INACTIVE: u64 = 1;

    struct Profile has key {
        id: UID,
        owner: address,
        display_name: String,
        bio: String,
        image_cid: String,
        walrus_bundle: String,
        interests: vector<String>,
        active: bool,
        created_at_ms: u64,
        updated_at_ms: u64,
    }

    struct ProfileCreated has copy, drop {
        profile: address,
        owner: address,
        created_at_ms: u64,
    }

    struct ProfileUpdated has copy, drop {
        profile: address,
        owner: address,
        updated_at_ms: u64,
    }

    public entry fun create(
        ctx: &mut TxContext,
        clock: &Clock,
        display_name: String,
        bio: String,
        image_cid: String,
        walrus_bundle: String,
        interests: vector<String>,
    ) {
        let now = clock::now_ms(clock);
        let sender = tx_context::sender(ctx);
        let profile = Profile {
            id: object::new(ctx),
            owner: sender,
            display_name,
            bio,
            image_cid,
            walrus_bundle,
            interests,
            active: true,
            created_at_ms: now,
            updated_at_ms: now,
        };
        let object_id = object::uid_to_address(&profile.id);
        event::emit(ProfileCreated { profile: object_id, owner: sender, created_at_ms: now });
        transfer::transfer(profile, sender);
    }

    public entry fun update(
        profile: &mut Profile,
        ctx: &mut TxContext,
        clock: &Clock,
        display_name: String,
        bio: String,
        image_cid: String,
        walrus_bundle: String,
        interests: vector<String>,
    ) {
        let sender = tx_context::sender(ctx);
        assert!(profile.owner == sender, E_UNAUTHORIZED);
        assert!(profile.active, E_INACTIVE);
        profile.display_name = display_name;
        profile.bio = bio;
        profile.image_cid = image_cid;
        profile.walrus_bundle = walrus_bundle;
        profile.interests = interests;
        let now = clock::now_ms(clock);
        profile.updated_at_ms = now;
        event::emit(ProfileUpdated { profile: object::uid_to_address(&profile.id), owner: sender, updated_at_ms: now });
    }

    public entry fun set_active(profile: &mut Profile, ctx: &mut TxContext, active: bool) {
        let sender = tx_context::sender(ctx);
        assert!(profile.owner == sender, E_UNAUTHORIZED);
        profile.active = active;
    }

    public entry fun burn(profile: Profile, ctx: &mut TxContext) {
        let sender = tx_context::sender(ctx);
        assert!(profile.owner == sender, E_UNAUTHORIZED);
        let Profile { id, .. } = profile;
        object::delete(id);
    }
}
