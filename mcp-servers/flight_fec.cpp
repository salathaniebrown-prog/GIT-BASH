#include <cstdint>
#include <cstddef>
constexpr size_t MAX_FRAME = 255;
struct FlightPacket { uint16_t scid; uint8_t hop_count; uint8_t len; uint8_t data[MAX_FRAME]; uint32_t crc32; };
uint32_t compute_ccsds_crc(const FlightPacket& pkt) {
    uint32_t crc = 0xFFFFFFFFu;
    const size_t bound = (pkt.len <= MAX_FRAME) ? pkt.len : MAX_FRAME;
    for (size_t i = 0; i < bound; ++i) {
        crc ^= static_cast<uint32_t>(pkt.data[i]);
        for (uint8_t b = 0; b < 8; ++b) crc = (crc & 1u) ? ((crc >> 1) ^ 0xEDB88320u) : (crc >> 1);
    }
    return ~crc;
}
