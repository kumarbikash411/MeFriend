package com.mefriend.repository;

import com.mefriend.entity.Call;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import jakarta.persistence.LockModeType;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CallRepository extends JpaRepository<Call, UUID> {
    /** Row lock so two devices ending the same call cannot both be charged. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Call c where c.id = :id")
    Optional<Call> findByIdForUpdate(UUID id);

    Optional<Call> findFirstByCalleeIdAndStatusAndCreatedAtAfterOrderByCreatedAtDesc(
            UUID calleeId, Call.CallStatus status, LocalDateTime after);

    Page<Call> findByCallerId(UUID callerId, Pageable pageable);
    Page<Call> findByCalleeId(UUID calleeId, Pageable pageable);
    Page<Call> findByCallerIdOrCalleeId(UUID callerId, UUID calleeId, Pageable pageable);
}
