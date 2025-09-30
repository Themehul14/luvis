#[test_only]
module lovis::lovis_profile_test {
    use lovis::lovis_profile::{Self, LovisProfile, ProfileCap};
    use sui::test_scenario::{Self, Scenario};
    use sui::test_utils;
    use sui::tx_context;
    use sui::object;
    use sui::string;
    use sui::clock;

    const ADMIN: address = @0xAD;
    const USER1: address = @0xA1;
    const USER2: address = @0xA2;

    #[test]
    fun test_create_profile() {
        let mut scenario = test_scenario::begin(ADMIN);
        let profile_cap = test_scenario::take_shared<ProfileCap>(&scenario);
        
        // Create profile for USER1
        lovis_profile::create_profile(
            &profile_cap,
            string::utf8(b"alice123"),
            string::utf8(b"Alice Johnson"),
            25,
            string::utf8(b"Female"),
            string::utf8(b"I love hiking and reading books"),
            string::utf8(b"https://walrus.example.com/profile1.jpg"),
            vector[
                string::utf8(b"hiking"),
                string::utf8(b"reading"),
                string::utf8(b"photography")
            ],
            string::utf8(b"San Francisco, CA"),
            string::utf8(b"walrus_content_id_123"),
            test_scenario::ctx(&mut scenario)
        );

        // Check if profile was created
        let profile = test_scenario::take_from_sender<LovisProfile>(&scenario);
        let (owner, username, display_name, age, gender, bio, is_verified, is_active, _created_at) = 
            lovis_profile::get_profile_info(&profile);
        
        assert!(owner == USER1, 0);
        assert!(username == string::utf8(b"alice123"), 1);
        assert!(display_name == string::utf8(b"Alice Johnson"), 2);
        assert!(age == 25, 3);
        assert!(gender == string::utf8(b"Female"), 4);
        assert!(bio == string::utf8(b"I love hiking and reading books"), 5);
        assert!(is_verified == false, 6);
        assert!(is_active == true, 7);

        test_scenario::return_to_sender(&scenario, profile);
        test_scenario::return_shared(profile_cap);
        test_scenario::end(scenario);
    }

    #[test]
    fun test_update_profile() {
        let mut scenario = test_scenario::begin(ADMIN);
        let profile_cap = test_scenario::take_shared<ProfileCap>(&scenario);
        
        // Create initial profile
        lovis_profile::create_profile(
            &profile_cap,
            string::utf8(b"alice123"),
            string::utf8(b"Alice Johnson"),
            25,
            string::utf8(b"Female"),
            string::utf8(b"Old bio"),
            string::utf8(b"https://walrus.example.com/profile1.jpg"),
            vector[string::utf8(b"hiking")],
            string::utf8(b"San Francisco, CA"),
            string::utf8(b"walrus_content_id_123"),
            test_scenario::ctx(&mut scenario)
        );

        let mut profile = test_scenario::take_from_sender<LovisProfile>(&scenario);
        
        // Update profile
        lovis_profile::update_profile(
            &mut profile,
            string::utf8(b"Alice Smith"),
            string::utf8(b"New updated bio"),
            string::utf8(b"https://walrus.example.com/new_profile1.jpg"),
            vector[
                string::utf8(b"hiking"),
                string::utf8(b"reading"),
                string::utf8(b"photography")
            ],
            string::utf8(b"New York, NY"),
            string::utf8(b"new_walrus_content_id_456"),
            test_scenario::ctx(&mut scenario)
        );

        // Verify updates
        let (owner, username, display_name, age, gender, bio, is_verified, is_active, _created_at) = 
            lovis_profile::get_profile_info(&profile);
        
        assert!(display_name == string::utf8(b"Alice Smith"), 0);
        assert!(bio == string::utf8(b"New updated bio"), 1);
        assert!(is_active == true, 2);

        test_scenario::return_to_sender(&scenario, profile);
        test_scenario::return_shared(profile_cap);
        test_scenario::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = lovis::lovis_profile::EInvalidAge)]
    fun test_create_profile_underage() {
        let mut scenario = test_scenario::begin(ADMIN);
        let profile_cap = test_scenario::take_shared<ProfileCap>(&scenario);
        
        // Try to create profile with age < 18
        lovis_profile::create_profile(
            &profile_cap,
            string::utf8(b"young_user"),
            string::utf8(b"Young User"),
            17, // Invalid age
            string::utf8(b"Other"),
            string::utf8(b"Too young"),
            string::utf8(b"https://walrus.example.com/young.jpg"),
            vector[string::utf8(b"gaming")],
            string::utf8(b"Nowhere"),
            string::utf8(b"walrus_content_id_young"),
            test_scenario::ctx(&mut scenario)
        );

        test_scenario::return_shared(profile_cap);
        test_scenario::end(scenario);
    }

    #[test]
    fun test_verify_profile() {
        let mut scenario = test_scenario::begin(ADMIN);
        let profile_cap = test_scenario::take_shared<ProfileCap>(&scenario);
        
        // Create profile
        lovis_profile::create_profile(
            &profile_cap,
            string::utf8(b"alice123"),
            string::utf8(b"Alice Johnson"),
            25,
            string::utf8(b"Female"),
            string::utf8(b"Verified user"),
            string::utf8(b"https://walrus.example.com/profile1.jpg"),
            vector[string::utf8(b"hiking")],
            string::utf8(b"San Francisco, CA"),
            string::utf8(b"walrus_content_id_123"),
            test_scenario::ctx(&mut scenario)
        );

        let mut profile = test_scenario::take_from_sender<LovisProfile>(&scenario);
        
        // Verify profile
        lovis_profile::verify_profile(&mut profile, test_scenario::ctx(&mut scenario));
        
        // Check if verified
        assert!(lovis_profile::is_profile_verified(&profile), 0);

        test_scenario::return_to_sender(&scenario, profile);
        test_scenario::return_shared(profile_cap);
        test_scenario::end(scenario);
    }

    #[test]
    fun test_deactivate_profile() {
        let mut scenario = test_scenario::begin(ADMIN);
        let profile_cap = test_scenario::take_shared<ProfileCap>(&scenario);
        
        // Create profile
        lovis_profile::create_profile(
            &profile_cap,
            string::utf8(b"alice123"),
            string::utf8(b"Alice Johnson"),
            25,
            string::utf8(b"Female"),
            string::utf8(b"Active user"),
            string::utf8(b"https://walrus.example.com/profile1.jpg"),
            vector[string::utf8(b"hiking")],
            string::utf8(b"San Francisco, CA"),
            string::utf8(b"walrus_content_id_123"),
            test_scenario::ctx(&mut scenario)
        );

        let mut profile = test_scenario::take_from_sender<LovisProfile>(&scenario);
        
        // Deactivate profile
        lovis_profile::deactivate_profile(&mut profile, test_scenario::ctx(&mut scenario));
        
        // Check if deactivated
        assert!(!lovis_profile::is_profile_active(&profile), 0);

        test_scenario::return_to_sender(&scenario, profile);
        test_scenario::return_shared(profile_cap);
        test_scenario::end(scenario);
    }
}
