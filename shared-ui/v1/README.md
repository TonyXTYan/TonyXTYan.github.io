# Shared presentation core v1

This is the first source release of the portable page/catalogue presentation layer. Every listed file was byte-identical across the independently reviewed SRKit, GRKit, QMKit and EMKit presentation copies. Source is here for use by isolated native builds, not a deployment of the hub or a replacement for each kit's physics.

The file manifest is the immutable interface. Verify it with `python3 -I tools/check_shared_ui.py`. To verify a local consumer's vendored directory, run the same check with `--vendor PATH`. The consumer records the full repository commit in `labs-shared.lock`; install from that exact tree, never a moving branch. Builds should compare bytes before publishing and fail closed if the lock or manifest does not match. Only kit-owned adapters listed in `manifest.json` are expected to supply local data and behavior; they are not overwritten by the shared vendor package.

The remaining non-identical presentation modules, active native renderer and model engines, kit-specific scientific metadata and generated documentation remain kit-owned. This release therefore establishes a reproducible, shared core; no claim is made that all native workbenches already use it or that a shared runtime migration is complete. Promote additional modules only after equivalent native tests and explicit adapter boundaries.
