package com.nhom09.backend.modules.citizen.catalog;

import com.nhom09.backend.common.config.SecurityConfig;
import com.nhom09.backend.common.identity.auth.service.JwtService;
import com.nhom09.backend.common.identity.security.filter.JwtAuthenticationFilter;
import com.nhom09.backend.common.identity.security.userdetails.AccountPrincipal;
import com.nhom09.backend.common.identity.security.userdetails.AccountUserDetailsService;
import com.nhom09.backend.common.identity.user.model.Account;
import com.nhom09.backend.common.identity.user.model.enums.Role;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import java.util.List;
import java.util.UUID;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(CatalogController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class})
class CatalogControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean CatalogService catalog;
    @MockitoBean JwtService jwt;
    @MockitoBean AccountUserDetailsService userDetails;

    @Test void unauthenticatedRequestsAreRejected() throws Exception {
        mvc.perform(get("/api/v1/citizen/packages")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/citizen/packages/GENERAL")).andExpect(status().isUnauthorized());
        verifyNoInteractions(catalog);
    }
    @Test void otherRolesCannotReadCitizenCatalog() throws Exception {
        mvc.perform(get("/api/v1/citizen/packages").with(user("doctor").roles("BAC_SI"))).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/citizen/packages/GENERAL").with(user("manager").roles("QUAN_LY"))).andExpect(status().isForbidden());
        verifyNoInteractions(catalog);
    }
    @Test void profileComesFromAuthenticatedPrincipalNotAUserSuppliedId() throws Exception {
        var id = UUID.randomUUID();
        var account = new Account("test-citizen", "Người kiểm thử", "unused", Role.NGUOI_DAN);
        account.setId(UUID.randomUUID()); account.getNguoiDung().setIdNguoiDung(id);
        when(catalog.list(id)).thenReturn(new CatalogResponse(new CatalogResponse.Profile(45, "NU", "Người trưởng thành", List.of()), List.of()));
        mvc.perform(get("/api/v1/citizen/packages").param("userId", UUID.randomUUID().toString())
                .with(user(new AccountPrincipal(account))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.profile.age").value(45))
                .andExpect(jsonPath("$.packages").isEmpty());
        verify(catalog).list(id);
    }
}
