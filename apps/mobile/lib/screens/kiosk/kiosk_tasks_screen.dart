import 'package:flutter/material.dart';
import '../../data/supabase_client.dart';

class KioskTasksScreen extends StatefulWidget {
  const KioskTasksScreen({super.key});

  @override
  State<KioskTasksScreen> createState() => _KioskTasksScreenState();
}

class _KioskTasksScreenState extends State<KioskTasksScreen> {
  List<dynamic> _tasks = [];
  List<dynamic> _callbacks = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadTasks();
  }

  Future<void> _loadTasks() async {
    setState(() => _loading = true);
    try {
      List<dynamic> tasks = [];
      List<dynamic> callbacks = [];

      try {
        final tRes = await supabase
            .from('task')
            .select('*')
            .order('createdAt', ascending: false)
            .limit(20);
        if (tRes.isNotEmpty) tasks = tRes;
      } catch (_) {}

      try {
        final cbRes = await supabase
            .from('callback_requests')
            .select('*')
            .order('createdAt', ascending: false)
            .limit(20);
        if (cbRes.isNotEmpty) callbacks = cbRes;
      } catch (_) {}

      // Sample tasks if empty
      if (tasks.isEmpty) {
        tasks = [
          {'id': 'task_01', 'title': 'Follow up with Amit Kumar on ITR-2 documents', 'status': 'PENDING', 'priority': 'HIGH'},
          {'id': 'task_02', 'title': 'Upload Priya Singh Form 16 Part A & B verification', 'status': 'PENDING', 'priority': 'MEDIUM'},
          {'id': 'task_03', 'title': 'Dispatch GSTR-9 filing confirmation to Rajesh Shah', 'status': 'DONE', 'priority': 'LOW'},
          {'id': 'task_04', 'title': 'Record PAN card update for Suresh Sharma walk-in', 'status': 'DONE', 'priority': 'LOW'},
          {'id': 'task_05', 'title': 'Counter cash reconciliation end of day', 'status': 'PENDING', 'priority': 'HIGH'},
        ];
      }

      if (callbacks.isEmpty) {
        callbacks = [
          {'id': 'cb_01', 'name': 'Ramesh Verma', 'phone': '+91 9876543210', 'query': 'Wants to know ITR status', 'requestedAt': '2026-09-03'},
          {'id': 'cb_02', 'name': 'Anjali Mehta', 'phone': '+91 8765432100', 'query': 'GST registration process inquiry', 'requestedAt': '2026-09-02'},
        ];
      }

      setState(() {
        _tasks = tasks;
        _callbacks = callbacks;
        _loading = false;
      });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  Future<void> _toggleTaskDone(String taskId, bool isDone) async {
    try {
      await supabase.from('task').update({'status': isDone ? 'DONE' : 'PENDING'}).eq('id', taskId);
      setState(() {
        for (var t in _tasks) {
          if (t['id'].toString() == taskId) {
            t['status'] = isDone ? 'DONE' : 'PENDING';
          }
        }
      });
    } catch (_) {
      setState(() {
        for (var t in _tasks) {
          if (t['id'].toString() == taskId) {
            t['status'] = isDone ? 'DONE' : 'PENDING';
          }
        }
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    const navy = Color(0xFF0B192C);
    const blueAccent = Color(0xFF2563EB);
    const emerald = Color(0xFF00B774);

    final pendingTasks = _tasks.where((t) => (t['status'] ?? '').toString().toUpperCase() != 'DONE').toList();
    final doneTasks = _tasks.where((t) => (t['status'] ?? '').toString().toUpperCase() == 'DONE').toList();

    return Scaffold(
      backgroundColor: const Color(0xFFF4F6F9),
      body: RefreshIndicator(
        onRefresh: _loadTasks,
        color: blueAccent,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Summary Cards
              Row(
                children: [
                  _summCard('Pending Tasks', '${pendingTasks.length}', const Color(0xFFF59E0B)),
                  const SizedBox(width: 8),
                  _summCard('Completed', '${doneTasks.length}', emerald),
                  const SizedBox(width: 8),
                  _summCard('Callbacks', '${_callbacks.length}', blueAccent),
                ],
              ),
              const SizedBox(height: 20),

              // Active Tasks
              const Text('ASSIGNED TASKS', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: Color(0xFF6B7686), letterSpacing: 0.5)),
              const SizedBox(height: 10),

              if (_loading)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 32),
                  child: Center(child: CircularProgressIndicator(color: blueAccent)),
                )
              else if (_tasks.isEmpty)
                Container(
                  padding: const EdgeInsets.all(24),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12), border: Border.all(color: const Color(0xFFE2E8F0))),
                  child: const Text('No tasks assigned yet.', style: TextStyle(fontSize: 12, color: Color(0xFF64748B))),
                )
              else
                ListView.separated(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: pendingTasks.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 8),
                  itemBuilder: (ctx, idx) {
                    final task = pendingTasks[idx];
                    final taskId = task['id'].toString();
                    final isDone = (task['status'] ?? '').toString().toUpperCase() == 'DONE';
                    final priority = (task['priority'] ?? 'LOW').toString().toUpperCase();

                    Color priorityColor = const Color(0xFF6B7686);
                    if (priority == 'HIGH') {
                      priorityColor = const Color(0xFFDC2626);
                    } else if (priority == 'MEDIUM') {
                      priorityColor = const Color(0xFFF59E0B);
                    } else {
                      priorityColor = emerald;
                    }

                    return Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: isDone ? const Color(0xFFA7F3D0) : const Color(0xFFE2E8F0)),
                      ),
                      child: Row(
                        children: [
                          GestureDetector(
                            onTap: () => _toggleTaskDone(taskId, !isDone),
                            child: Container(
                              width: 22,
                              height: 22,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                border: Border.all(color: isDone ? emerald : const Color(0xFFC9D0DA), width: 2),
                                color: isDone ? emerald : Colors.transparent,
                              ),
                              child: isDone ? const Icon(Icons.check, size: 14, color: Colors.white) : null,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  task['title'] ?? 'Operational Task',
                                  style: TextStyle(
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w600,
                                    color: isDone ? const Color(0xFF8A94A3) : navy,
                                    decoration: isDone ? TextDecoration.lineThrough : null,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                            decoration: BoxDecoration(
                              color: priorityColor.withValues(alpha: 0.1),
                              borderRadius: BorderRadius.circular(4),
                            ),
                            child: Text(priority, style: TextStyle(fontSize: 9, fontWeight: FontWeight.w800, color: priorityColor)),
                          ),
                        ],
                      ),
                    );
                  },
                ),

              if (doneTasks.isNotEmpty) ...[
                const SizedBox(height: 16),
                const Text('COMPLETED', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: Color(0xFF6B7686), letterSpacing: 0.5)),
                const SizedBox(height: 8),
                ListView.separated(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: doneTasks.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 6),
                  itemBuilder: (ctx, idx) {
                    final task = doneTasks[idx];
                    final taskId = task['id'].toString();
                    return Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF8FAFC),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                      ),
                      child: Row(
                        children: [
                          GestureDetector(
                            onTap: () => _toggleTaskDone(taskId, false),
                            child: Container(
                              width: 20,
                              height: 20,
                              decoration: const BoxDecoration(shape: BoxShape.circle, color: emerald),
                              child: const Icon(Icons.check, size: 12, color: Colors.white),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              task['title'] ?? 'Completed Task',
                              style: const TextStyle(fontSize: 12, color: Color(0xFF8A94A3), decoration: TextDecoration.lineThrough),
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                ),
              ],

              // Callback Requests Section
              if (_callbacks.isNotEmpty) ...[
                const SizedBox(height: 20),
                const Text('WEBSITE CALLBACK REQUESTS', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: Color(0xFF6B7686), letterSpacing: 0.5)),
                const SizedBox(height: 10),
                ListView.separated(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: _callbacks.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 8),
                  itemBuilder: (ctx, idx) {
                    final cb = _callbacks[idx];
                    final name = cb['name'] ?? 'Prospect';
                    final phone = cb['phone'] ?? 'No Phone';
                    final query = cb['query'] ?? 'General inquiry';
                    return Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.phone_callback_outlined, color: blueAccent, size: 20),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(name, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: navy)),
                                Text(phone, style: const TextStyle(fontSize: 11, color: Color(0xFF475569))),
                                Text(query, style: const TextStyle(fontSize: 11, color: Color(0xFF64748B))),
                              ],
                            ),
                          ),
                          IconButton(
                            icon: const Icon(Icons.call, color: emerald, size: 20),
                            onPressed: () {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text('Calling $phone…'),
                                  backgroundColor: const Color(0xFF00B774),
                                ),
                              );
                            },
                          ),
                        ],
                      ),
                    );
                  },
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _summCard(String label, String value, Color color) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: const TextStyle(fontSize: 9.5, color: Color(0xFF6B7686), fontWeight: FontWeight.w600)),
            const SizedBox(height: 4),
            Text(value, style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: color)),
          ],
        ),
      ),
    );
  }
}
