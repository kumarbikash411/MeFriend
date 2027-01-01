package com.mefriend.repository;

import com.mefriend.entity.Call;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

import java.util.UUID;
import java.util.List;

@Repository
public interface CallRepository extends JpaRepository<Call, UUID> {
    Page<Call> findByCallerId(UUID callerId, Pageable pageable);
    Page<Call> findByCalleeId(UUID calleeId, Pageable pageable);
    Page<Call> findByCallerIdOrCalleeId(UUID callerId, UUID calleeId, Pageable pageable);
    List<Call> findByCalleeIdAndStatus(UUID calleeId, Call.CallStatus status);
}
