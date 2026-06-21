package com.musicstory.service

import com.fasterxml.jackson.databind.ObjectMapper
import com.musicstory.dto.AiResult
import com.musicstory.dto.AnalysisDto
import com.musicstory.entity.Analysis
import com.musicstory.repository.AnalysisRepository
import org.springframework.beans.factory.annotation.Value
import org.springframework.core.io.ByteArrayResource
import org.springframework.http.ContentDisposition
import org.springframework.http.HttpEntity
import org.springframework.http.HttpHeaders
import org.springframework.http.MediaType
import org.springframework.http.client.JdkClientHttpRequestFactory
import org.springframework.stereotype.Service
import org.springframework.util.LinkedMultiValueMap
import org.springframework.util.MultiValueMap
import org.springframework.web.client.RestClient
import java.io.File
import java.net.http.HttpClient
import java.nio.file.Files
import java.nio.file.Paths
import java.time.Instant
import java.util.*

@Service
class AnalysisService(
    private val analysisRepository: AnalysisRepository,
    private val objectMapper: ObjectMapper,
    @Value("\${ai.service.url}")
    private val aiServiceUrl: String,
    @Value("\${app.upload.dir}")
    private val uploadDir: String
) {
    private val restClient: RestClient = RestClient.builder()
        .baseUrl(aiServiceUrl)
        .requestFactory(
            JdkClientHttpRequestFactory(
                HttpClient.newBuilder()
                    .version(HttpClient.Version.HTTP_1_1)
                    .build()
            )
        )
        .build()
    init {
        Files.createDirectories(Paths.get(uploadDir))
    }

    fun createAnalysis(originalFilename: String, audioBytes: ByteArray): Analysis {
        val id = UUID.randomUUID()
        val ext = originalFilename.substringAfterLast('.', "bin")
        val storedFilename = "$id.$ext"
        val targetPath = Paths.get(uploadDir, storedFilename)
        Files.write(targetPath, audioBytes)
        val analysis = Analysis(
            id = id,
            originalFilename = originalFilename,
            audioFilename = storedFilename,
            createdAt = Instant.now(),
            status = "PROCESSING"
        )
        return analysisRepository.save(analysis)
    }

    fun processWithAi(analysisId: UUID): Analysis {
        val analysis = analysisRepository.findById(analysisId).orElseThrow()
        val audioFile = File("$uploadDir/${analysis.audioFilename}")
        if (!audioFile.exists()) {
            analysis.status = "FAILED"
            return analysisRepository.save(analysis)
        }
        return try {
            val aiResult = callAiService(audioFile, analysis.originalFilename)
            analysis.mood = aiResult.mood
            analysis.featuresJson = objectMapper.writeValueAsString(aiResult.features)
            analysis.story = aiResult.story
            analysis.imageUrl = aiResult.imageUrl
            analysis.status = "COMPLETED"
            analysisRepository.save(analysis)

        } catch (e: Exception) {
            analysis.status = "FAILED"
            analysis.story = "Błąd podczas przetwarzania AI: ${e.message}"
            println("=== BŁĄD AI SERVICE ===")
            e.printStackTrace()
            analysisRepository.save(analysis)
        }
    }

    private fun callAiService(audioFile: File, originalFilename: String): AiResult {
        try {
            val fileBytes = Files.readAllBytes(audioFile.toPath())
            val resource = ByteArrayResource(fileBytes)
            val headers = HttpHeaders().apply {
                contentType = MediaType.valueOf("audio/mpeg")
                contentDisposition = ContentDisposition.builder("form-data")
                    .name("file")
                    .filename(originalFilename)
                    .build()
            }
            val fileEntity = HttpEntity(resource, headers)
            val body: MultiValueMap<String, Any> = LinkedMultiValueMap()
            body.add("file", fileEntity)
            return restClient.post()
                .uri("/process")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(body)
                .retrieve()
                .onStatus({ status -> status.isError }) { _, response ->
                    val errorBody = response.body.bufferedReader().use { it.readText() }
                    throw RuntimeException("AI Service error (${response.statusCode}): $errorBody")
                }
                .body(AiResult::class.java)
                ?: throw RuntimeException("Brak odpowiedzi z AI Service")
        } catch (e: Exception) {
            println("=== BŁĄD W callAiService ===")
            e.printStackTrace()
            throw e
        }
    }

    fun getAnalysis(id: UUID): AnalysisDto? {
        return analysisRepository.findById(id).map { toDto(it) }.orElse(null)
    }

    fun getRecentAnalyses(): List<AnalysisDto> {
        return analysisRepository.findTop20ByOrderByCreatedAtDesc().map { toDto(it) }
    }

    fun getAudioFile(id: UUID): File? {
        val analysis = analysisRepository.findById(id).orElse(null) ?: return null
        val path = Paths.get(uploadDir, analysis.audioFilename ?: return null)
        return if (Files.exists(path)) path.toFile() else null
    }

    private fun toDto(analysis: Analysis): AnalysisDto {
        val features = analysis.featuresJson?.let {
            try {
                @Suppress("UNCHECKED_CAST")
                objectMapper.readValue(it, Map::class.java) as Map<String, Any>
            } catch (e: Exception) { null }
        }
        return AnalysisDto(
            id = analysis.id!!,
            originalFilename = analysis.originalFilename,
            createdAt = analysis.createdAt,
            mood = analysis.mood,
            features = features,
            story = analysis.story,
            imageUrl = analysis.imageUrl,
            status = analysis.status
        )
    }
}