#!/bin/bash

# DON'T EDIT OR REMOVE THIS FILE

cd "$(dirname "$0")" || exit

# Config
# The frontend listens directly on the sandbox preview port 3100. Historically the frontend was wrapped by
# goalfybridge, which injected a visual editing toolbar (select element / change text color / send commands);
# that feature has been retired: the frontend's vite serves 3100 directly, the bridge is no longer started,
# and the editing toolbar no longer appears on the preview page.
BACKEND_CMD="tsx watch"
FRONTEND_CMD="vite"
BACKEND_DIR="./backend"
FRONTEND_DIR="./frontend"

# Color definitions
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
NC='\033[0m' # reset color

# Get the backend PID
get_be_pid() {
    ps -ef | grep "$BACKEND_CMD" | grep -v grep | awk '{print $2}'
}

# Get the frontend PID
get_fe_pid() {
    ps -ef | grep "$FRONTEND_CMD" | grep -v grep | awk '{print $2}'
}

# Fix a clone_project side effect: the file service copies the project via S3 server-side copy, and S3 does not
# preserve symlink metadata, so node_modules/.bin/* symlinks degrade into real files (hard copies), which makes
# vite's executable-entry path resolution wrong and the frontend fails to start. When .bin/vite has degraded,
# npm rebuild re-links the symlinks; --ignore-scripts skips lifecycle scripts and only rebuilds symlinks (~350ms observed).
fix_bin_symlinks_if_degraded() {
    local bin="$FRONTEND_DIR/node_modules/.bin/vite"
    if [ -d "$FRONTEND_DIR/node_modules/.bin" ] && [ -f "$bin" ] && [ ! -L "$bin" ]; then
        printf "${YELLOW}[!] %s/node_modules/.bin degraded to hard copies (clone_project side effect), rebuilding symlinks${NC}\n" "$FRONTEND_DIR"
        (cd "$FRONTEND_DIR" && npm rebuild --bin-links --ignore-scripts 2>&1 | tail -3)
    fi
}

# Ensure dependencies are complete and usable: judge completeness by "whether the key artifact exists", not just by
# whether the node_modules directory exists — a snapshot restore / interrupted previous install can leave a "directory
# present but incomplete" node_modules (typical: vite/tsx not found). When incomplete, mv the old directory aside
# (not rm): on EFS/NFS, rm on open files gets silly-renamed to .nfs* and reports EBUSY; rename needs no unlink and
# avoids the lock. Always finish installing deps before starting services; never install while the dev server runs.
# Put node_modules on the local disk (rootfs), not /workspace: /workspace is gVisor 9p → host EFS, and writing tens of
# thousands of small node_modules files is ~150x slower than the local disk — the main cause of install timeouts
# (observed 9p 52s vs local 6s).
# Approach: npm install in a local staging dir (npm only touches the node_modules in its cwd), then symlink it back
# into the project; source stays on /workspace (EFS, cross-node / synced), node_modules goes local (rebuildable;
# auto-reinstalled if lost on wake).
# --prefer-online: refresh the packument from origin, bypassing notarget caused by a stale prewarmed cache version list.
ensure_deps() {
    local dir="$1" marker="$2"
    ( cd "$dir" || exit 1
      local key; key=$(printf '%s' "$PWD" | md5sum | cut -c1-16)
      local stage="${LOCAL_NM_ROOT:-/var/cache/nodemods}/$key"
      # key artifact present (symlink resolves to local) → deps complete, skip
      [ -e "node_modules/$marker" ] && return 0
      printf "${YELLOW}Installing %s dependencies to the local disk %s (avoiding slow 9p/EFS writes)...${NC}\n" "$dir" "$stage"
      mkdir -p "$stage"
      cp -f package.json "$stage/" 2>/dev/null
      cp -f package-lock.json "$stage/" 2>/dev/null
      if [ -f "$stage/package-lock.json" ]; then
          ( cd "$stage" && { npm ci --prefer-online || npm install --prefer-online; } )
      else
          ( cd "$stage" && npm install --prefer-online )
      fi
      # mv the old real directory aside (historically installed on 9p) instead of rm (rm on EFS hits .nfs* locks and EBUSY), then point to local
      [ -L node_modules ] || { [ -d node_modules ] && mv node_modules "node_modules.broken.$(date +%s)" 2>/dev/null; }
      ln -sfn "$stage/node_modules" node_modules )
}

# Status check
show_status() {
    BE_PID=$(get_be_pid)
    FE_PID=$(get_fe_pid)

    printf "${CYAN}--- service status ---${NC}\n"
    if [ -n "$BE_PID" ]; then
        printf "Backend: ${GREEN}running${NC} (PID: %s)\n" "$BE_PID"
    else
        printf "Backend: ${RED}stopped${NC}\n"
    fi

    if [ -n "$FE_PID" ]; then
        printf "Frontend: ${GREEN}running${NC} (PID: %s)\n" "$FE_PID"
    else
        printf "Frontend: ${RED}stopped${NC}\n"
    fi
    printf "${CYAN}--------------------${NC}\n"
}

# Start the backend
start_backend() {
    # Idempotent + port fallback: skip only when the backend PID exists AND port 8000 is reachable
    if [ -n "$(get_be_pid)" ]; then
        if curl -fs --max-time 2 -o /dev/null http://localhost:8000/ 2>/dev/null; then
            printf "${GREEN}[~] Backend already running and port reachable, skipping restart${NC}\n"
            return
        fi
        printf "${YELLOW}[!] Backend PID exists but port 8000 is unreachable, forcing restart${NC}\n"
    fi
    stop_backend
    printf "${GREEN}[+] Starting backend...${NC}\n"
    # Install deps to the local disk (avoid slow 9p writes / timeouts); marker=.bin/tsx (the backend runner, present only when install is complete)
    ensure_deps "$BACKEND_DIR" ".bin/tsx"
    cd "$BACKEND_DIR" || exit
    nohup npx tsx watch src/index.ts > ../backend.log 2>&1 &
    cd ..
}

# Start the frontend
start_frontend() {
    # Idempotent + port fallback: skip only when the frontend PID exists AND port 3100 is reachable
    if [ -n "$(get_fe_pid)" ]; then
        if curl -fs --max-time 2 -o /dev/null http://localhost:3100/ 2>/dev/null; then
            printf "${GREEN}[~] Frontend already running and port reachable, skipping restart${NC}\n"
            return
        fi
        printf "${YELLOW}[!] Frontend PID exists but port 3100 is unreachable, forcing restart${NC}\n"
    fi
    stop_frontend
    # First fix degraded .bin/ symlinks (clone_project side effect), then start vite
    printf "${GREEN}[+] Starting frontend...${NC}\n"
    # Install deps to the local disk (avoid slow 9p writes / timeouts); marker=.bin/vite (the frontend runner, present only when install is complete)
    ensure_deps "$FRONTEND_DIR" ".bin/vite"
    # After ensure_deps, node_modules is a symlink to the local disk; fix .bin degradation (clone_project side effect) once more as a fallback
    fix_bin_symlinks_if_degraded
    cd "$FRONTEND_DIR" || exit
    nohup npm run dev > ../frontend.log 2>&1 &
    cd ..
}

# Stop the backend
stop_backend() {
    BE_PID=$(get_be_pid)
    if [ -n "$BE_PID" ]; then
        kill $BE_PID && printf "${RED}[-] Backend stopped${NC}\n"
    else
        printf "Backend not running\n"
    fi
}

# Stop the frontend
stop_frontend() {
    FE_PID=$(get_fe_pid)
    if [ -n "$FE_PID" ]; then
        kill $FE_PID && printf "${RED}[-] Frontend stopped${NC}\n"
    else
        printf "Frontend not running\n"
    fi
}

# Stop all services
stop_services() {
    stop_backend
    stop_frontend
}

# Command dispatch
case "$1" in
    start)
        start_backend
        start_frontend
        sleep 1
        show_status
        ;;
    stop)
        stop_services
        ;;
    status)
        show_status
        ;;
    backend)
        start_backend
        ;;
    frontend)
        start_frontend
        ;;
    *)
        printf "Usage: %s {start|stop|status|backend|frontend}\n" "$0"
        exit 1
esac
