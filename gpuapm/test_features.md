# GPU APM - Feature Testing Guide

This guide will help you test all the newly implemented features.

## Prerequisites

1. Start the backend server:
   ```bash
   cd backend
   python3 main.py
   ```

2. Start the frontend server (in a new terminal):
   ```bash
   cd frontend
   python3 -m http.server 8000
   ```

3. Open your browser to http://localhost:8000

## Test 1: Frontend Pagination - Nodes Page

### Steps:
1. Navigate to the **Nodes** tab
2. Initially, you should see up to 12 nodes per page (if fewer nodes exist, you'll see all of them)
3. Check that pagination controls appear at the top and bottom of the nodes grid
4. Test the pagination:
   - Click the "Next Page" button (right arrow)
   - Click the "Previous Page" button (left arrow)
   - Click "First Page" (double left arrow)
   - Click "Last Page" (double right arrow)
   - Change "items per page" dropdown (12, 24, 48, 96)
5. Verify page numbers update correctly in the pagination info

### Expected Results:
- ✓ Pagination controls are visible and styled correctly
- ✓ Page navigation works smoothly
- ✓ Changing items per page resets to page 1
- ✓ Page info shows correct current page and total pages
- ✓ Navigation buttons are disabled appropriately (e.g., "Previous" on page 1)

## Test 2: Frontend Pagination - Runs/Jobs Page

### Steps:
1. Navigate to the **Runs** tab
2. Follow the same steps as Test 1
3. Use the status and owner filters to test that pagination updates correctly when filtering

### Expected Results:
- ✓ Pagination works identically to the Nodes page
- ✓ Filtering updates pagination correctly
- ✓ Total items count reflects filtered results

## Test 3: Seed Data Script

### Steps:
1. Stop any running metrics generator
2. Run the seed data script:
   ```bash
   cd backend
   python3 seed_data.py
   ```
3. When prompted:
   - Choose whether to clear existing data (y/n)
   - Enter number of nodes to create (default: 30)
   - Enter number of jobs to create (default: 50)
4. Wait for the script to complete
5. Refresh the frontend and check the dashboard

### Expected Results:
- ✓ Script creates the specified number of nodes
- ✓ Script creates the specified number of jobs
- ✓ Some jobs are automatically allocated and started (~40%)
- ✓ Nodes appear with various providers (PrimeIntellect, Modal, AWS, GCP, Azure, On-Premise)
- ✓ Jobs have different statuses (pending, running)
- ✓ Dashboard shows updated statistics

## Test 4: Job Submission Form

### Steps:
1. Navigate to the **Runs** tab
2. Click the "Create New Job" button in the header
3. A modal should open with a job submission form
4. Fill out the form:
   - Job Name: "Test Training Job"
   - Owner: your username
   - Workload Type: Training
   - Priority: 7
   - Number of GPUs: 2 (optional)
   - Preferred GPU Type: A100-80GB (optional)
   - Description: "Testing job submission feature"
   - Auto-start: checked
5. Click "Create Job"

### Expected Results:
- ✓ Modal opens correctly with all form fields
- ✓ Form validation works (required fields marked with *)
- ✓ Job is created successfully
- ✓ Success message appears
- ✓ Modal closes automatically
- ✓ New job appears in the runs list
- ✓ If auto-start is enabled and GPUs are specified, job attempts to allocate resources

### Error Cases to Test:
1. Try submitting with empty required fields → Should show validation errors
2. Try with invalid priority (< 1 or > 10) → Should prevent submission
3. Create a job when no GPUs are available → Job created but stays pending

## Test 5: End-to-End Workflow

### Steps:
1. Clear existing data using seed_data.py
2. Create 10 nodes with the seed script
3. Create 5 jobs with the seed script
4. Open the frontend
5. Navigate through different tabs:
   - **Overview**: Check cluster statistics
   - **Nodes**: Use pagination to browse nodes
   - **Runs**: Use pagination to browse jobs
6. Create a new job via the form
7. Start the mock metrics generator:
   ```bash
   cd backend
   python3 mock_metrics_generator.py
   ```
8. Watch the metrics update in real-time

### Expected Results:
- ✓ All tabs load correctly
- ✓ Pagination works on both Nodes and Runs pages
- ✓ Job creation works through the UI
- ✓ Metrics update every 3 seconds
- ✓ Running jobs show training progress
- ✓ GPU utilization metrics update
- ✓ Cost calculations update

## Test 6: Edge Cases

### Test with Zero Items:
1. Clear all data
2. Check pagination doesn't show when there are no items
3. "Empty state" message should appear

### Test with Exactly One Page:
1. Create exactly 12 nodes/jobs
2. Pagination controls should show but navigation buttons should be disabled

### Test with Large Dataset:
1. Create 100+ nodes and jobs
2. Test pagination performance
3. Switch between different page sizes

## Summary Checklist

- [ ] Pagination works on Nodes page
- [ ] Pagination works on Runs page
- [ ] Pagination controls are properly styled
- [ ] Page navigation (first, prev, next, last) works
- [ ] Items per page selector works
- [ ] Seed data script creates nodes successfully
- [ ] Seed data script creates jobs successfully
- [ ] Job submission modal opens correctly
- [ ] Job submission form validates input
- [ ] Jobs are created successfully via the form
- [ ] Auto-allocation works when enabled
- [ ] Pagination updates correctly after filtering
- [ ] All features work together in end-to-end workflow

## Notes

- The pagination state is maintained separately for nodes and runs
- Pagination resets to page 1 when changing items per page or applying filters
- The seed data script generates random data with realistic distributions
- Jobs created with auto-start and GPU requirements will attempt automatic allocation

## Troubleshooting

### Pagination not showing:
- Check that you have more items than the items-per-page setting
- Verify the CSS file has been loaded correctly

### Job creation fails:
- Check the browser console for errors
- Verify the backend is running on port 5001
- Check backend logs for API errors

### Seed script fails:
- Ensure the backend is running
- Check if the API endpoints are accessible
- Verify no port conflicts

## Performance Notes

- Pagination is client-side for better performance
- Large datasets (1000+ items) should still perform well
- The seed script may take a few seconds to create many items

---

**All features have been successfully implemented!** 🎉
