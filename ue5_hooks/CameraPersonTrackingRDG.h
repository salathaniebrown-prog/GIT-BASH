#pragma once
#include "CoreMinimal.h"
#include "RenderGraphBuilder.h"
#include "RenderGraphUtils.h"
#include "RHIBreadcrumbs.h"

// Unified RDG Breadcrumb Scopes for UE 5.5/5.6 (Vulkan & DX12 Multi-Queue)
struct FDatacenterCameraTelemetryPass
{
    static void DispatchMultiFeedTracking(
        FRDGBuilder& GraphBuilder,
        FRDGTextureRef GMSLCoaxInput,
        FRDGTextureRef RealSenseDepthRGBInput,
        FRDGTextureRef LocalRTSPNDIInput,
        FRDGBufferRef PersonBoundingBoxOutput)
    {
        RDG_EVENT_SCOPE(GraphBuilder, "Datacenter.CameraIngestAndPersonIntel");
        RDG_GPU_STAT_SCOPE(GraphBuilder, Stat_DatacenterCameraIntel);

        {
            RDG_EVENT_SCOPE(GraphBuilder, "Camera.GMSL_Coax_ZeroCopyIngest");
            // Vulkan/DX12 external memory DMA import barrier
        }

        {
            RDG_EVENT_SCOPE(GraphBuilder, "Camera.RealSense_DepthRGB_Align");
            // Depth-to-RGB spatial alignment pass
        }

        {
            RDG_EVENT_SCOPE(GraphBuilder, "Camera.Local_RTSP_NDI_Decode");
            // Hardware NVDEC / Vulkan Video local loopback decode
        }

        {
            RDG_EVENT_SCOPE_FINAL(GraphBuilder, "PersonIntel.AsyncCompute_Inference");
            // Async Compute queue person pose/tracking extraction -> PersonBoundingBoxOutput
        }
    }
};
