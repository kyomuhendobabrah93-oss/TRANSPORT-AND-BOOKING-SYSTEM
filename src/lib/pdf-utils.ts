import jsPDF from "jspdf";
import "jspdf-autotable";

// Extend jsPDF type for autotable
declare module "jspdf" {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
    lastAutoTable: { finalY: number };
  }
}

const KU_GREEN = [30, 96, 61] as const;
const KU_GOLD = [205, 168, 53] as const;

function addHeader(doc: jsPDF, title: string) {
  // Green header band
  doc.setFillColor(...KU_GREEN);
  doc.rect(0, 0, 210, 32, "F");
  // Gold accent line
  doc.setFillColor(...KU_GOLD);
  doc.rect(0, 32, 210, 2, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("KABALE UNIVERSITY", 105, 14, { align: "center" });
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Transport Management System", 105, 21, { align: "center" });
  doc.setFontSize(8);
  doc.text(title, 105, 28, { align: "center" });

  doc.setTextColor(0, 0, 0);
  return 40;
}

function addFooter(doc: jsPDF) {
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(120, 120, 120);
    doc.text(
      `Generated on ${new Date().toLocaleDateString()} | Page ${i} of ${pageCount}`,
      105,
      290,
      { align: "center" }
    );
  }
}

export function generateReceipt(booking: any) {
  const doc = new jsPDF();
  let y = addHeader(doc, "PAYMENT RECEIPT");

  // Receipt number
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text(`Receipt No: KU-${booking.id.slice(0, 8).toUpperCase()}`, 14, y);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(`Date: ${new Date(booking.created_at).toLocaleDateString()}`, 196, y, { align: "right" });
  y += 10;

  // Student details
  doc.setFillColor(245, 245, 240);
  doc.rect(14, y, 182, 28, "F");
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("Student Details", 18, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Name: ${booking.profiles?.full_name || "N/A"}`, 18, y + 14);
  doc.text(`Email: ${booking.profiles?.email || "N/A"}`, 18, y + 20);
  doc.text(`Student ID: ${booking.profiles?.student_id || "N/A"}`, 110, y + 14);
  y += 35;

  // Trip details
  doc.setFillColor(245, 245, 240);
  doc.rect(14, y, 182, 28, "F");
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("Trip Details", 18, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const routeName = booking.schedules?.routes?.name || "N/A";
  doc.text(`Route: ${routeName}`, 18, y + 14);
  doc.text(`Travel Date: ${booking.travel_date}`, 18, y + 20);
  doc.text(`Departure: ${booking.schedules?.departure_time?.slice(0, 5) || "N/A"}`, 110, y + 14);
  doc.text(`Seats: ${booking.seats}`, 110, y + 20);
  y += 35;

  // Payment details
  doc.setFillColor(245, 245, 240);
  doc.rect(14, y, 182, 22, "F");
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("Payment Information", 18, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const fare = Number(booking.schedules?.routes?.fare_student || 0) * booking.seats;
  doc.text(`Amount Paid: ${fare.toLocaleString()} UGX`, 18, y + 15);
  doc.text(`Method: ${(booking.payment_method || "N/A").replace("_", " ").toUpperCase()}`, 110, y + 15);
  y += 30;

  // Status badge
  doc.setFillColor(...KU_GREEN);
  doc.roundedRect(14, y, 40, 10, 2, 2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text(`STATUS: ${booking.status.toUpperCase()}`, 16, y + 7);
  doc.setTextColor(0, 0, 0);

  addFooter(doc);
  doc.save(`KU_Receipt_${booking.id.slice(0, 8)}.pdf`);
}

export function generateBookingSummaryReport(bookings: any[]) {
  const doc = new jsPDF();
  let y = addHeader(doc, "BOOKING SUMMARY REPORT");

  // Summary stats
  const total = bookings.length;
  const pending = bookings.filter((b) => b.status === "pending").length;
  const approved = bookings.filter((b) => b.status === "approved").length;
  const rejected = bookings.filter((b) => b.status === "rejected").length;
  const totalRevenue = bookings
    .filter((b) => b.status === "approved")
    .reduce((sum, b) => sum + Number(b.schedules?.routes?.fare_student || 0) * b.seats, 0);

  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("Summary", 14, y);
  y += 6;

  doc.autoTable({
    startY: y,
    head: [["Metric", "Value"]],
    body: [
      ["Total Bookings", String(total)],
      ["Pending", String(pending)],
      ["Approved", String(approved)],
      ["Rejected", String(rejected)],
      ["Est. Revenue (Approved)", `${totalRevenue.toLocaleString()} UGX`],
    ],
    theme: "grid",
    headStyles: { fillColor: KU_GREEN },
    margin: { left: 14, right: 14 },
    styles: { fontSize: 9 },
  });

  y = doc.lastAutoTable.finalY + 10;

  // Detailed table
  doc.setFont("helvetica", "bold");
  doc.text("All Bookings", 14, y);
  y += 4;

  doc.autoTable({
    startY: y,
    head: [["Student", "Route", "Date", "Seats", "Payment", "Status"]],
    body: bookings.map((b) => [
      b.profiles?.full_name || "N/A",
      b.schedules?.routes?.name || "N/A",
      b.travel_date,
      String(b.seats),
      (b.payment_method || "N/A").replace("_", " "),
      b.status,
    ]),
    theme: "striped",
    headStyles: { fillColor: KU_GREEN },
    margin: { left: 14, right: 14 },
    styles: { fontSize: 8 },
  });

  addFooter(doc);
  doc.save(`KU_Booking_Summary_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function generateRoutePerformanceReport(bookings: any[], routes: any[]) {
  const doc = new jsPDF();
  let y = addHeader(doc, "ROUTE PERFORMANCE REPORT");

  // Aggregate per route
  const routeStats = routes.map((r: any) => {
    const routeBookings = bookings.filter((b: any) => b.schedules?.routes?.id === r.id);
    const approved = routeBookings.filter((b: any) => b.status === "approved");
    const revenue = approved.reduce((s: number, b: any) => s + Number(r.fare_student) * b.seats, 0);
    return {
      name: r.name,
      total: routeBookings.length,
      approved: approved.length,
      pending: routeBookings.filter((b: any) => b.status === "pending").length,
      rejected: routeBookings.filter((b: any) => b.status === "rejected").length,
      totalSeats: approved.reduce((s: number, b: any) => s + b.seats, 0),
      revenue,
    };
  });

  doc.autoTable({
    startY: y,
    head: [["Route", "Total", "Approved", "Pending", "Rejected", "Seats", "Revenue (UGX)"]],
    body: routeStats.map((r) => [
      r.name,
      String(r.total),
      String(r.approved),
      String(r.pending),
      String(r.rejected),
      String(r.totalSeats),
      r.revenue.toLocaleString(),
    ]),
    theme: "striped",
    headStyles: { fillColor: KU_GREEN },
    margin: { left: 14, right: 14 },
    styles: { fontSize: 8 },
  });

  addFooter(doc);
  doc.save(`KU_Route_Performance_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function generateStudentActivityReport(bookings: any[]) {
  const doc = new jsPDF();
  let y = addHeader(doc, "STUDENT ACTIVITY REPORT");

  // Group by student
  const studentMap: Record<string, { name: string; email: string; studentId: string; bookings: any[] }> = {};
  bookings.forEach((b: any) => {
    const uid = b.user_id;
    if (!studentMap[uid]) {
      studentMap[uid] = {
        name: b.profiles?.full_name || "Unknown",
        email: b.profiles?.email || "",
        studentId: b.profiles?.student_id || "",
        bookings: [],
      };
    }
    studentMap[uid].bookings.push(b);
  });

  const students = Object.values(studentMap);

  doc.autoTable({
    startY: y,
    head: [["Student", "Email", "Student ID", "Total Bookings", "Approved", "Pending"]],
    body: students.map((s) => [
      s.name,
      s.email,
      s.studentId || "N/A",
      String(s.bookings.length),
      String(s.bookings.filter((b: any) => b.status === "approved").length),
      String(s.bookings.filter((b: any) => b.status === "pending").length),
    ]),
    theme: "striped",
    headStyles: { fillColor: KU_GREEN },
    margin: { left: 14, right: 14 },
    styles: { fontSize: 8 },
  });

  addFooter(doc);
  doc.save(`KU_Student_Activity_${new Date().toISOString().slice(0, 10)}.pdf`);
}
