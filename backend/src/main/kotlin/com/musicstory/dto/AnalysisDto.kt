package com.musicstory.dto

import java.time.Instant
import java.util.*

data class AnalysisDto(
    val id: UUID,
    val originalFilename: String,
    val createdAt: Instant,
    val mood: String?,
    val features: Map<String, Any>?,
    val story: String?,
    val imageUrl: String?,
    val status: String
)

data class AiResult(
    val mood: String,
    val features: Map<String, Any>,
    val story: String,
    val imageUrl: String
)