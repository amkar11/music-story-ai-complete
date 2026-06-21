package com.musicstory.repository

import com.musicstory.entity.Analysis
import org.springframework.data.jpa.repository.JpaRepository
import java.util.*

interface AnalysisRepository : JpaRepository<Analysis, UUID> {
    fun findTop20ByOrderByCreatedAtDesc(): List<Analysis>
}