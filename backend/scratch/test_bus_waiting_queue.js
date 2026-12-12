/**
 * End-to-End Verification Script: Watchman Simultaneous Bus Arrivals & Waiting Queue
 * Uses an isolated test tenant (TEST_COL_QUEUE) and cleans up only its own test records.
 * Run with: node backend/scratch/test_bus_waiting_queue.js
 */
import assert from 'node:assert/strict';

const BASE_URL = process.env.API_URL || 'http://localhost:5000/api';
const TEST_TENANT = 'TEST_COL_QUEUE';

async function req(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-tenant-id': TEST_TENANT,
      'x-college-id': TEST_TENANT,
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function run() {
  const createdIds = [];
  const suffix = Date.now().toString().slice(-4);

  try {
    console.log('1. Registering 3 isolated test buses (Not Arrived)...');
    for (let i = 1; i <= 3; i++) {
      const { status, data } = await req('/buses', {
        method: 'POST',
        body: JSON.stringify({
          busNumber: `TEST-Q${i}-${suffix}`,
          ownerName: 'Test Fleet',
          driverName: `Test Driver ${i}`,
          contactNumber: `999990000${i}`,
          route: `TEST-ROUTE-${i}`,
          capacity: 50,
          collegeId: TEST_TENANT,
        }),
      });
      assert.equal(status, 201, `Expected 201 creating bus ${i}, got ${status}: ${JSON.stringify(data)}`);
      assert.equal(data.data.currentStatus, 'Not Arrived');
      createdIds.push(data.data._id);
    }

    console.log('2. Marking all 3 buses as arriving simultaneously in Waiting Queue...');
    const qRes = await req('/buses/waiting-queue', {
      method: 'POST',
      body: JSON.stringify({ busIds: createdIds, gate: 'Gate 1 (Main Entrance)' }),
    });
    assert.equal(qRes.status, 200, `Waiting queue failed: ${JSON.stringify(qRes.data)}`);

    const list1 = await req('/buses');
    const qBuses1 = (list1.data.data || []).filter((b) => createdIds.includes(b._id));
    assert.equal(qBuses1.length, 3, 'All 3 test buses should be returned');
    qBuses1.forEach((b) => assert.equal(b.currentStatus, 'Waiting', `${b.busNumber} should be Waiting`));

    console.log('3. Recording Entry for Bus 1...');
    const e1 = await req(`/buses/${createdIds[0]}/entry`, {
      method: 'POST',
      body: JSON.stringify({ gate: 'Gate 1 (Main Entrance)', watchmanName: 'Test Guard' }),
    });
    assert.equal(e1.status, 201, `Bus 1 entry failed: ${JSON.stringify(e1.data)}`);

    console.log('4. Verifying ONLY Bus 1 is Arrived while Bus 2 & Bus 3 remain Waiting...');
    const list2 = await req('/buses');
    const byId2 = new Map((list2.data.data || []).map((b) => [b._id, b]));
    assert.equal(byId2.get(createdIds[0]).currentStatus, 'Arrived');
    assert.equal(byId2.get(createdIds[1]).currentStatus, 'Waiting');
    assert.equal(byId2.get(createdIds[2]).currentStatus, 'Waiting');

    console.log('5. Testing duplicate entry prevention on Bus 1...');
    const dup1 = await req(`/buses/${createdIds[0]}/entry`, {
      method: 'POST',
      body: JSON.stringify({ gate: 'Gate 1 (Main Entrance)', watchmanName: 'Test Guard' }),
    });
    assert.equal(dup1.status, 400, `Expected 400 duplicate prevention, got ${dup1.status}`);

    console.log('6. Recording Entry for Bus 2 and Bus 3...');
    const e2 = await req(`/buses/${createdIds[1]}/entry`, {
      method: 'POST',
      body: JSON.stringify({ gate: 'Gate 1 (Main Entrance)', watchmanName: 'Test Guard' }),
    });
    assert.equal(e2.status, 201);
    const e3 = await req(`/buses/${createdIds[2]}/entry`, {
      method: 'POST',
      body: JSON.stringify({ gate: 'Gate 1 (Main Entrance)', watchmanName: 'Test Guard' }),
    });
    assert.equal(e3.status, 201);

    console.log('7. Verifying separate entry timestamps and logs for all 3 buses...');
    const list3 = await req('/buses');
    const byId3 = new Map((list3.data.data || []).map((b) => [b._id, b]));
    createdIds.forEach((id) => {
      const b = byId3.get(id);
      assert.equal(b.currentStatus, 'Arrived');
      assert.ok(b.todayArrival, `Expected todayArrival for ${b.busNumber}`);
      assert.ok(b.todayLogId, `Expected separate todayLogId for ${b.busNumber}`);
    });
    assert.notEqual(byId3.get(createdIds[0]).todayLogId, byId3.get(createdIds[1]).todayLogId);
    assert.notEqual(byId3.get(createdIds[1]).todayLogId, byId3.get(createdIds[2]).todayLogId);

    console.log('✅ ALL 7 CHECKS PASSED!');
  } finally {
    console.log('Cleaning up test buses...');
    for (const id of createdIds) {
      await req(`/buses/${id}`, { method: 'DELETE' }).catch(() => {});
    }
  }
}

run().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
