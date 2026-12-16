package com.nhom09.backend.modules.citizen.uc05_book_appointment.repository;

import com.nhom09.backend.common.model.entity.TramYTe;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TramYTeRepository extends JpaRepository<TramYTe, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from TramYTe t where t.maTram = :code")
    Optional<TramYTe> lockByCode(String code);
}
