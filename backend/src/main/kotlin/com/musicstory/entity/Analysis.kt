package com.musicstory.entity

import jakarta.persistence.*
import java.time.Instant
import java.util.*

@Entity
@Table(name = "analyses")
data class Analysis(
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    var id: UUID? = null,

    @Column(nullable = false)
    var originalFilename: String = "",

    @Column
    var audioFilename: String? = null,

    @Column(nullable = false)
    var createdAt: Instant = Instant.now(),

    @Column(length = 200)
    var mood: String? = null,

    @Column(columnDefinition = "TEXT")
    var featuresJson: String? = null,

    @Column(columnDefinition = "TEXT")
    var story: String? = null,

    @Column(columnDefinition = "TEXT")
    var imageUrl: String? = null,

    @Column(length = 20)
    var status: String = "PENDING"
)