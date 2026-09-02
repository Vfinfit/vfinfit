import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../models/models.dart';
import '../theme/os_theme.dart';

class Client360Sheet extends StatelessWidget {
  final Customer customer;

  const Client360Sheet({super.key, required this.customer});

  static void show(BuildContext context, Customer customer) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => Client360Sheet(customer: customer),
    );
  }

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: MediaQuery.of(context).size.height * 0.8,
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      CircleAvatar(
                        backgroundColor: OSTheme.navyPrimary,
                        child: Text(
                          customer.name.substring(0, 1).toUpperCase(),
                          style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(customer.name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                          Text(customer.phone, style: const TextStyle(fontSize: 12, color: OSTheme.textSecondary)),
                        ],
                      ),
                    ],
                  ),
                  IconButton(
                    icon: const Icon(Icons.close),
                    onPressed: () => Navigator.pop(context),
                  ),
                ],
              ),
              const Divider(height: 24),
              // KYC & PAN summary
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: OSTheme.slateBg,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: OSTheme.slateBorder),
                ),
                child: Column(
                  children: [
                    _buildRow('PAN Number', customer.panNumber),
                    const SizedBox(height: 6),
                    _buildRow('KYC Status', customer.kycStatus, color: OSTheme.emeraldGreen),
                    const SizedBox(height: 6),
                    _buildRow('Referral Channel', customer.referralSource),
                    const SizedBox(height: 6),
                    _buildRow('Lifetime Value', '₹${customer.totalSpent.toStringAsFixed(0)}'),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              // Quick action buttons
              Row(
                children: [
                  Expanded(
                    child: ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: OSTheme.emeraldGreen,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      icon: const Icon(Icons.chat, size: 18),
                      label: const Text('WhatsApp CA', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                      onPressed: () async {
                        final uri = Uri.parse('https://wa.me/919155790632');
                        if (await canLaunchUrl(uri)) launchUrl(uri);
                      },
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: OutlinedButton.icon(
                      style: OutlinedButton.styleFrom(
                        foregroundColor: OSTheme.navyPrimary,
                        side: const BorderSide(color: OSTheme.slateBorder),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      icon: const Icon(Icons.folder_shared_outlined, size: 18),
                      label: const Text('View Vault', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                      onPressed: () {},
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildRow(String label, String value, {Color? color}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: const TextStyle(fontSize: 12, color: OSTheme.textSecondary)),
        Text(value, style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: color ?? OSTheme.textPrimary)),
      ],
    );
  }
}
