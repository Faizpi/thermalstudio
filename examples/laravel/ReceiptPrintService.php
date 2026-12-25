<?php

namespace App\Services;

use Mike42\Escpos\PrintConnectors\NetworkPrintConnector;
use Mike42\Escpos\Printer;

/**
 * Example: Laravel service using the PHP output exported from Thermal Studio.
 *
 * Install:
 *   composer require mike42/escpos-php
 */
class ReceiptPrintService
{
    public function printToLan(string $printerIp, array $order, int $port = 9100): void
    {
        $connector = new NetworkPrintConnector($printerIp, $port);
        $printer = new Printer($connector);
        $cols = 32; // 32 for 58mm Font A, 48 for 80mm Font A

        try {
            $printer->initialize();
            $printer->setJustification(Printer::JUSTIFY_CENTER);
            $printer->setEmphasis(true);
            $printer->setTextSize(2, 1);
            $printer->text(($order['store_name'] ?? 'MY STORE') . "\n");
            $printer->setTextSize(1, 1);
            $printer->setEmphasis(false);

            $printer->setJustification(Printer::JUSTIFY_LEFT);
            $printer->text(str_repeat('-', $cols) . "\n");

            $subtotal = 0;
            foreach ($order['items'] as $item) {
                $gross = $item['qty'] * $item['price'];
                $subtotal += $gross;
                $printer->text($item['name'] . "\n");
                $left = $item['qty'] . ' x Rp ' . number_format($item['price'], 0, ',', '.');
                $right = 'Rp ' . number_format($gross, 0, ',', '.');
                $gap = max(1, $cols - strlen($left) - strlen($right));
                $printer->text($left . str_repeat(' ', $gap) . $right . "\n");
            }

            $printer->text(str_repeat('=', $cols) . "\n");
            $printer->setEmphasis(true);
            $totalStr = 'Rp ' . number_format($subtotal, 0, ',', '.');
            $printer->text('TOTAL' . str_repeat(' ', max(1, $cols - 5 - strlen($totalStr))) . $totalStr . "\n");
            $printer->setEmphasis(false);

            $printer->feed(3);
            $printer->cut(Printer::CUT_PARTIAL);
        } finally {
            $printer->close();
        }
    }
}
