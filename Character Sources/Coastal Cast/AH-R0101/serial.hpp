// The Lab normally runs its independent frame groups in dispatch_apply.
// Keep the same groups and traversal order, executing them on this thread.
#include <dispatch/dispatch.h>
static inline void serialFrames(size_t count, dispatch_queue_t, void (^work)(size_t)) {
    for (size_t i = 0; i < count; ++i) work(i);
}
#undef dispatch_apply
#define dispatch_apply serialFrames
