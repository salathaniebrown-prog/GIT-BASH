#!/usr/bin/env bash
set -e
CFS_DIR="${1:-$HOME/projects/GIT-BASH/backups/v1159_ecss_cfs/cFS_bundle_scaffold}"
mkdir -p "$CFS_DIR/cfe" "$CFS_DIR/osal" "$CFS_DIR/psp" "$CFS_DIR/apps"
cat << "CMAKE" > "$CFS_DIR/CMakeLists.txt"
cmake_minimum_required(VERSION 3.16)
project(ASTRA_CFS_MISSION C)
set(SIMULATION "native" CACHE STRING "Target OSAL/PSP (native=POSIX/Linux, vxworks, rtems)")
set(ENABLE_UNIT_TESTS OFF CACHE BOOL "Disable unit/smoke tests per workflow policy")
# git submodule init && git submodule update (local mirror ready)
# add_subdirectory(osal)
# add_subdirectory(cfe)
CMAKE
echo "[+] cFS CMake native Linux/POSIX scaffold ready at $CFS_DIR"
