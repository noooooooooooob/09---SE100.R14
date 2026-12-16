package com.nhom09.backend.modules.doctor;

import com.nhom09.backend.common.model.entity.ThamSo;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DoctorParameterRepository extends JpaRepository<ThamSo, String> {
}
