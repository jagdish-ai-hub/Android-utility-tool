package com.notificationbridge.app.data.repository

/** Outcome of uploading a single batch from the offline queue. */
sealed interface FlushResult {
    /** Nothing was pending. */
    data object Empty : FlushResult

    /** The batch was accepted (or duplicates) and removed from the queue - safe to pull another batch. */
    data object Uploaded : FlushResult

    /** The server rejected the batch (4xx); bad rows had their attempt count bumped/marked failed.
     *  Do not immediately retry within the same worker run - wait for the next scheduled run. */
    data object Rejected : FlushResult

    /** Network or server (5xx) failure - the whole batch is untouched, caller should back off and retry. */
    data object RetryNeeded : FlushResult
}
