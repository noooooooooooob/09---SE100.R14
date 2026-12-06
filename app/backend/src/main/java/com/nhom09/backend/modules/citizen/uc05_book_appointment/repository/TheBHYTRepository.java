package com.nhom09.backend.modules.citizen.uc05_book_appointment.repository;

import com.nhom09.backend.common.model.entity.TheBHYT;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface TheBHYTRepository extends JpaRepository<TheBHYT, String> {
    Optional<TheBHYT> findByIdNguoiDan(UUID idNguoiDan);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from TheBHYT t where t.idNguoiDan = :citizenId")
    Optional<TheBHYT> findByCitizenIdForUpdate(@Param("citizenId") UUID citizenId);
}
