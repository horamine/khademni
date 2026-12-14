package com.example.userservice.controller;

import com.example.userservice.entity.AvailabilityStatus;
import com.example.userservice.entity.Client;
import com.example.userservice.entity.Freelancer;
import com.example.userservice.entity.Governorate;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Membership;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.service.JwtService;
import com.example.userservice.support.TestUsers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The other test classes share the same in-memory database: each test here uses a job title
 * with a unique marker, so only its own freelancers match.
 */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class FreelancerSearchTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private JwtService jwtService;
    @Autowired
    private MembershipRepository membershipRepository;

    private String marker;
    private String companyToken;

    @BeforeEach
    void setUp() {
        marker = UUID.randomUUID().toString().substring(0, 8);
        Client company = TestUsers.client(userRepository, "Lina", "Sfax Digital");
        companyToken = TestUsers.bearer(jwtService, company);

        add("Amira", Governorate.SFAX, List.of("Angular", "TypeScript"), 300, 4.8, 5, AvailabilityStatus.AVAILABLE);
        add("Bilel", Governorate.TUNIS, List.of("Java", "Spring"), 200, 4.2, 3, AvailabilityStatus.SOON);
        add("Chaima", Governorate.SFAX, List.of("Angular"), 450, 3.5, 2, AvailabilityStatus.AVAILABLE);
        add("Dali", Governorate.SOUSSE, List.of("Figma"), null, null, 0, AvailabilityStatus.UNAVAILABLE);
    }

    private void add(String name, Governorate city, List<String> skills, Integer rate, Double rating, int count,
                     AvailabilityStatus availability) {
        Freelancer f = TestUsers.freelancer(userRepository, name);
        f.setJobTitle("Développeur " + marker);
        f.setCity(city);
        f.setSkills(new java.util.ArrayList<>(skills));
        f.setDailyRate(rate);
        f.setRatingAverage(rating);
        f.setRatingCount(count);
        f.setAvailabilityStatus(availability);
        userRepository.save(f);
    }

    private ResultActions search(String query) throws Exception {
        return mockMvc.perform(get("/api/freelancers/search?jobTitle=" + marker + query)
                        .header("Authorization", companyToken))
                .andExpect(status().isOk());
    }

    @Test
    void bestRatedFirstByDefaultAndNoEmail() throws Exception {
        search("")
                .andExpect(jsonPath("$.totalElements").value(4))
                .andExpect(jsonPath("$.content[0].name").value("Amira"))
                .andExpect(jsonPath("$.content[1].name").value("Bilel"))
                .andExpect(jsonPath("$.content[2].name").value("Chaima"))
                .andExpect(jsonPath("$.content[3].name").value("Dali"))
                .andExpect(jsonPath("$.content[0].email").doesNotExist());
    }

    @Test
    void theCardSaysWhoIsAMemberOfKhademni() throws Exception {
        Freelancer amira = userRepository.findAll().stream()
                .filter(u -> u instanceof Freelancer f && ("Développeur " + marker).equals(f.getJobTitle()) && "Amira".equals(f.getName()))
                .map(Freelancer.class::cast).findFirst().orElseThrow();
        Membership m = new Membership();
        m.setUserId(amira.getId());
        m.setMemberNumber("KH-T-" + marker);
        m.setFounder(true);
        m.setAdmittedOn(LocalDate.of(2026, 12, 12));
        membershipRepository.save(m);

        search("")
                .andExpect(jsonPath("$.content[0].name").value("Amira"))
                .andExpect(jsonPath("$.content[0].member").value(true))
                .andExpect(jsonPath("$.content[1].member").value(false))
                .andExpect(jsonPath("$.content[3].member").value(false));
    }

    @Test
    void filtersCombine() throws Exception {
        search("&city=SFAX").andExpect(jsonPath("$.totalElements").value(2));
        search("&skill=angu").andExpect(jsonPath("$.totalElements").value(2));
        search("&skill=angular&maxRate=350")
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].name").value("Amira"));
        search("&minRating=4").andExpect(jsonPath("$.totalElements").value(2));
        search("&available=true").andExpect(jsonPath("$.totalElements").value(2));
        search("&available=true&minRating=4&city=SFAX&skill=TYPESCRIPT")
                .andExpect(jsonPath("$.content[0].name").value("Amira"));
    }

    @Test
    void sortByRate() throws Exception {
        search("&sort=rateAsc")
                .andExpect(jsonPath("$.content[0].name").value("Bilel"))
                .andExpect(jsonPath("$.content[3].name").value("Dali"));
        search("&sort=rateDesc")
                .andExpect(jsonPath("$.content[0].name").value("Chaima"))
                .andExpect(jsonPath("$.content[3].name").value("Dali"));
    }

    @Test
    void serverSidePaging() throws Exception {
        search("&size=3&page=0")
                .andExpect(jsonPath("$.content.length()").value(3))
                .andExpect(jsonPath("$.totalPages").value(2));
        search("&size=3&page=1")
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].name").value("Dali"));
    }

    @Test
    void wildcardsAreSearchedAsText() throws Exception {
        search("&skill=%25").andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void unknownCityIsABadRequest() throws Exception {
        mockMvc.perform(get("/api/freelancers/search?city=PARIS").header("Authorization", companyToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PARAMETER"));
    }
}
