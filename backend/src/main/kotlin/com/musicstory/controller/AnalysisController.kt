package com.musicstory.controller

import com.musicstory.dto.AnalysisDto
import com.musicstory.service.AnalysisService
import org.springframework.core.io.FileSystemResource
import org.springframework.http.*
import org.springframework.web.bind.annotation.*
import org.springframework.web.multipart.MultipartFile
import java.util.*

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = ["*"])
class AnalysisController(
    private val analysisService: AnalysisService
) {

    @PostMapping("/analyses", consumes = [MediaType.MULTIPART_FORM_DATA_VALUE])
    fun uploadAndAnalyze(@RequestParam("file") file: MultipartFile): ResponseEntity<AnalysisDto> {
        if (file.isEmpty) return ResponseEntity.badRequest().build()

        val analysis = analysisService.createAnalysis(file.originalFilename ?: "audio", file.bytes)
        val processed = analysisService.processWithAi(analysis.id!!)

        return ResponseEntity.ok(analysisService.getAnalysis(processed.id!!))
    }

    @GetMapping("/analyses")
    fun getRecent(): List<AnalysisDto> = analysisService.getRecentAnalyses()

    @GetMapping("/analysis/{id}")
    fun getOne(@PathVariable id: UUID): ResponseEntity<AnalysisDto> {
        val dto = analysisService.getAnalysis(id)
        return if (dto != null) ResponseEntity.ok(dto) else ResponseEntity.notFound().build()
    }

    @GetMapping("/audio/{id}")
    fun getAudio(@PathVariable id: UUID): ResponseEntity<FileSystemResource> {
        val file = analysisService.getAudioFile(id) ?: return ResponseEntity.notFound().build()
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType("audio/mpeg"))
            .body(FileSystemResource(file))
    }
}