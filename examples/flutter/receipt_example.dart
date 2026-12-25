import 'package:esc_pos_utils_plus/esc_pos_utils_plus.dart';

/// Example: Drop the Dynamic POS function exported from Thermal Studio
/// directly into your Flutter POS checkout flow.
///
/// pubspec.yaml:
///   dependencies:
///     esc_pos_utils_plus: ^2.0.4
Future<List<int>> printSampleOrder() async {
  final profile = await CapabilityProfile.load();
  final generator = Generator(PaperSize.mm58, profile);
  final List<int> bytes = [];

  bytes.addAll(generator.reset());
  bytes.addAll(generator.text(
    'FAIZPI COFFEE',
    styles: const PosStyles(
      align: PosAlign.center,
      bold: true,
      width: PosTextSize.size2,
    ),
  ));
  bytes.addAll(generator.hr(ch: '-', len: 32));
  bytes.addAll(generator.text('Kopi Susu Gula Aren'));
  bytes.addAll(generator.text('2 x Rp 24.000          Rp 48.000'));
  bytes.addAll(generator.hr(ch: '=', len: 32));
  bytes.addAll(generator.text(
    'TOTAL                  Rp 48.000',
    styles: const PosStyles(bold: true),
  ));
  bytes.addAll(generator.qrcode(
    'https://thermalstudio.dev/r/INV-0042',
    align: PosAlign.center,
    size: QRSize.Size4,
  ));
  bytes.addAll(generator.feed(3));
  bytes.addAll(generator.cut(mode: PosCutMode.partial));

  // Send `bytes` via your Bluetooth / LAN / USB printer package (e.g. blue_thermal_printer, print_bluetooth_thermal, or Socket.connect)
  return bytes;
}
