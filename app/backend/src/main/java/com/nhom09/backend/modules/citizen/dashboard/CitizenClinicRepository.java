package com.nhom09.backend.modules.citizen.dashboard;

import com.nhom09.backend.common.model.entity.TramYTe;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CitizenClinicRepository extends JpaRepository<TramYTe, String> {
}
