package com.mefriend.repository;

import com.mefriend.entity.CoinPack;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface CoinPackRepository extends JpaRepository<CoinPack, UUID> {
    Optional<CoinPack> findByCoinsAndIsActiveTrue(Integer coins);
}
