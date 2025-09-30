module lovis::lovis_profile {
    use sui::object::{Self, UID};
    use sui::transfer;
    use sui::tx_context::{Self, TxContext};
    use sui::event;
    use sui::string::{Self, String};
    use sui::clock::{Self, Clock};
    use sui::sui::SUI;
    use sui::coin::{Self, Coin};
    use sui::balance::{Self, Balance};

    /// Error codes
    const EProfileNotFound: u64 = 0;
    const EUnauthorized: u64 = 1;
    const EProfileAlreadyExists: u64 = 2;
    const EInvalidAge: u64 = 3;
    const EProfileNotActive: u64 = 4;

    /// Capability to create profiles
    struct ProfileCap has key, store {
        id: UID,
    }

    /// Main profile NFT structure
    struct LovisProfile has key {
        id: UID,
        owner: address,
        username: String,
        display_name: String,
        age: u8,
        gender: String,
        bio: String,
        profile_picture_url: String,
        interests: vector<String>,
        location: String,
        is_verified: bool,
        is_active: bool,
        created_at: u64,
        updated_at: u64,
        walrus_content_id: String,
    }

    /// Match record between two profiles
    struct Match has key, store {
        id: UID,
        profile1: ID,
        profile2: ID,
        created_at: u64,
        is_active: bool,
    }

    /// Events
    struct ProfileCreated has copy, drop {
        profile_id: ID,
        owner: address,
        username: String,
    }

    struct ProfileUpdated has copy, drop {
        profile_id: ID,
        owner: address,
    }

    struct MatchCreated has copy, drop {
        match_id: ID,
        profile1: ID,
        profile2: ID,
    }

    /// Initialize the module
    fun init(ctx: &mut TxContext) {
        transfer::share_object(ProfileCap {
            id: object::new(ctx),
        });
    }

    /// Create a new profile NFT
    public entry fun create_profile(
        _cap: &ProfileCap,
        username: String,
        display_name: String,
        age: u8,
        gender: String,
        bio: String,
        profile_picture_url: String,
        interests: vector<String>,
        location: String,
        walrus_content_id: String,
        ctx: &mut TxContext
    ) {
        // Validate age (must be 18+)
        assert!(age >= 18, EInvalidAge);
        
        let profile = LovisProfile {
            id: object::new(ctx),
            owner: tx_context::sender(ctx),
            username: username,
            display_name: display_name,
            age: age,
            gender: gender,
            bio: bio,
            profile_picture_url: profile_picture_url,
            interests: interests,
            location: location,
            is_verified: false,
            is_active: true,
            created_at: clock::timestamp_ms(clock::Clock {
                id: object::id_from_address(@0x6),
                timestamp_ms: 0,
            }),
            updated_at: clock::timestamp_ms(clock::Clock {
                id: object::id_from_address(@0x6),
                timestamp_ms: 0,
            }),
            walrus_content_id: walrus_content_id,
        };

        let profile_id = object::id(&profile);
        let owner = tx_context::sender(ctx);

        // Emit creation event
        event::emit(ProfileCreated {
            profile_id,
            owner,
            username: string::bytes(&username),
        });

        // Transfer profile to sender (soulbound - non-transferable after creation)
        transfer::transfer(profile, owner);
    }

    /// Update profile information
    public entry fun update_profile(
        profile: &mut LovisProfile,
        new_display_name: String,
        new_bio: String,
        new_profile_picture_url: String,
        new_interests: vector<String>,
        new_location: String,
        new_walrus_content_id: String,
        ctx: &mut TxContext
    ) {
        // Verify ownership
        assert!(profile.owner == tx_context::sender(ctx), EUnauthorized);
        assert!(profile.is_active, EProfileNotActive);

        // Update fields
        profile.display_name = new_display_name;
        profile.bio = new_bio;
        profile.profile_picture_url = new_profile_picture_url;
        profile.interests = new_interests;
        profile.location = new_location;
        profile.walrus_content_id = new_walrus_content_id;
        profile.updated_at = clock::timestamp_ms(clock::Clock {
            id: object::id_from_address(@0x6),
            timestamp_ms: 0,
        });

        // Emit update event
        event::emit(ProfileUpdated {
            profile_id: object::id(profile),
            owner: profile.owner,
        });
    }

    /// Update profile age (with verification)
    public entry fun update_age(
        profile: &mut LovisProfile,
        new_age: u8,
        ctx: &mut TxContext
    ) {
        assert!(profile.owner == tx_context::sender(ctx), EUnauthorized);
        assert!(new_age >= 18, EInvalidAge);
        assert!(profile.is_active, EProfileNotActive);

        profile.age = new_age;
        profile.updated_at = clock::timestamp_ms(clock::Clock {
            id: object::id_from_address(@0x6),
            timestamp_ms: 0,
        });

        event::emit(ProfileUpdated {
            profile_id: object::id(profile),
            owner: profile.owner,
        });
    }

    /// Verify a profile (admin function)
    public entry fun verify_profile(
        profile: &mut LovisProfile,
        ctx: &mut TxContext
    ) {
        // In a real implementation, this would be restricted to admin addresses
        // For now, allowing any caller for testing purposes
        assert!(profile.is_active, EProfileNotActive);

        profile.is_verified = true;
        profile.updated_at = clock::timestamp_ms(clock::Clock {
            id: object::id_from_address(@0x6),
            timestamp_ms: 0,
        });

        event::emit(ProfileUpdated {
            profile_id: object::id(profile),
            owner: profile.owner,
        });
    }

    /// Deactivate a profile (soft delete)
    public entry fun deactivate_profile(
        profile: &mut LovisProfile,
        ctx: &mut TxContext
    ) {
        assert!(profile.owner == tx_context::sender(ctx), EUnauthorized);

        profile.is_active = false;
        profile.updated_at = clock::timestamp_ms(clock::Clock {
            id: object::id_from_address(@0x6),
            timestamp_ms: 0,
        });

        event::emit(ProfileUpdated {
            profile_id: object::id(profile),
            owner: profile.owner,
        });
    }

    /// Create a match between two profiles
    public entry fun create_match(
        profile1: &LovisProfile,
        profile2: &LovisProfile,
        ctx: &mut TxContext
    ) {
        // Ensure both profiles are active
        assert!(profile1.is_active, EProfileNotActive);
        assert!(profile2.is_active, EProfileNotActive);
        
        // Ensure profiles are different
        assert!(object::id(profile1) != object::id(profile2), 5);

        let match_record = Match {
            id: object::new(ctx),
            profile1: object::id(profile1),
            profile2: object::id(profile2),
            created_at: clock::timestamp_ms(clock::Clock {
                id: object::id_from_address(@0x6),
                timestamp_ms: 0,
            }),
            is_active: true,
        };

        let match_id = object::id(&match_record);

        // Emit match event
        event::emit(MatchCreated {
            match_id,
            profile1: object::id(profile1),
            profile2: object::id(profile2),
        });

        // Transfer match to a shared object or keep it owned by the caller
        transfer::transfer(match_record, tx_context::sender(ctx));
    }

    /// Get profile information (view function)
    public fun get_profile_info(profile: &LovisProfile): (address, String, String, u8, String, String, bool, bool, u64) {
        (
            profile.owner,
            profile.username,
            profile.display_name,
            profile.age,
            profile.gender,
            profile.bio,
            profile.is_verified,
            profile.is_active,
            profile.created_at,
        )
    }

    /// Get profile interests
    public fun get_interests(profile: &LovisProfile): vector<String> {
        profile.interests
    }

    /// Get profile location
    public fun get_location(profile: &LovisProfile): String {
        profile.location
    }

    /// Get Walrus content ID
    public fun get_walrus_content_id(profile: &LovisProfile): String {
        profile.walrus_content_id
    }

    /// Check if profile is active
    public fun is_profile_active(profile: &LovisProfile): bool {
        profile.is_active
    }

    /// Check if profile is verified
    public fun is_profile_verified(profile: &LovisProfile): bool {
        profile.is_verified
    }
}
