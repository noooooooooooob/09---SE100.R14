package com.nhom09.backend.common.identity.auth.service;

import com.nhom09.backend.common.identity.auth.dto.request.ChangePasswordRequest;
import com.nhom09.backend.common.identity.auth.dto.request.LoginRequest;
import com.nhom09.backend.common.identity.user.model.Account;
import com.nhom09.backend.common.identity.user.model.enums.Role;
import com.nhom09.backend.common.identity.user.repository.AccountRepository;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:authsessions;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.flyway.enabled=false",
        "app.bootstrap.manager.identifier=",
        "app.jwt.secret=AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8="
})
@AutoConfigureMockMvc
class AuthSessionWorkflowTest {
    private static final String AUTH = "/api/v1/auth";
    private static final String CURRENT_PASSWORD = "MatKhauKiemThu123!";
    private static final String NEW_PASSWORD = "MatKhauMoiKiemThu456!";

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired AccountRepository accounts;
    @Autowired PasswordEncoder passwords;

    @ParameterizedTest
    @EnumSource(value = Role.class, names = {"NGUOI_DAN", "BAC_SI"})
    void logoutRevokesOneSessionAndChangingPasswordRevokesAllSessions(Role role) throws Exception {
        String identifier = "auth-session-" + role.name().toLowerCase(java.util.Locale.ROOT);
        accounts.save(new Account(identifier, "Tài khoản kiểm thử", passwords.encode(CURRENT_PASSWORD), role));

        String first = login(identifier, CURRENT_PASSWORD);
        String second = login(identifier, CURRENT_PASSWORD);
        assertThat(first).isNotEqualTo(second);
        currentAccount(first, 200);
        currentAccount(second, 200);

        mvc.perform(post(AUTH + "/logout").header(HttpHeaders.AUTHORIZATION, bearer(first)))
                .andExpect(status().isNoContent());
        currentAccount(first, 401);
        currentAccount(second, 200);

        String third = login(identifier, CURRENT_PASSWORD);
        mvc.perform(post(AUTH + "/change-password").header(HttpHeaders.AUTHORIZATION, bearer(second))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(new ChangePasswordRequest(CURRENT_PASSWORD, NEW_PASSWORD))))
                .andExpect(status().isOk());
        currentAccount(second, 401);
        currentAccount(third, 401);
        mvc.perform(post(AUTH + "/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(new LoginRequest(identifier, CURRENT_PASSWORD))))
                .andExpect(status().isUnauthorized());
        currentAccount(login(identifier, NEW_PASSWORD), 200);
    }

    private String login(String identifier, String password) throws Exception {
        String body = mvc.perform(post(AUTH + "/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(new LoginRequest(identifier, password))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return json.readTree(body).get("token").asText();
    }

    private void currentAccount(String token, int expected) throws Exception {
        mvc.perform(get(AUTH + "/me").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().is(expected));
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }
}
