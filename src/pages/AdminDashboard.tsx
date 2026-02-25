import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  Bus, LogOut, CheckCircle, XCircle, Clock, Users, MapPin, Trash2,
  Edit, FileText, Download, BarChart3,
} from "lucide-react";
import { motion } from "framer-motion";
import AdminRouteForm from "@/components/AdminRouteForm";
import AdminEditRouteForm from "@/components/AdminEditRouteForm";
import type { Tables } from "@/integrations/supabase/types";
import {
  generateReceipt,
  generateBookingSummaryReport,
  generateRoutePerformanceReport,
  generateStudentActivityReport,
} from "@/lib/pdf-utils";

type Route = Tables<"routes">;

const AdminDashboard = () => {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<any[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [showRouteForm, setShowRouteForm] = useState(false);
  const [editingRoute, setEditingRoute] = useState<Route | null>(null);

  const fetchData = async () => {
    const [bookingsRes, routesRes] = await Promise.all([
      supabase
        .from("bookings")
        .select("*, schedules(*, routes(*))")
        .order("created_at", { ascending: false }),
      supabase.from("routes").select("*").order("name"),
    ]);
    const rawBookings = bookingsRes.data || [];
    const userIds = [...new Set(rawBookings.map((b: any) => b.user_id))];
    let profilesMap: Record<string, any> = {};
    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name, email, student_id")
        .in("user_id", userIds);
      (profiles || []).forEach((p: any) => {
        profilesMap[p.user_id] = p;
      });
    }
    const b = rawBookings.map((bk: any) => ({ ...bk, profiles: profilesMap[bk.user_id] || null }));
    setBookings(b);
    setRoutes(routesRes.data || []);
    setStats({
      total: b.length,
      pending: b.filter((x) => x.status === "pending").length,
      approved: b.filter((x) => x.status === "approved").length,
      rejected: b.filter((x) => x.status === "rejected").length,
    });
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const updateBooking = async (id: string, status: "approved" | "rejected", userId: string, routeName: string) => {
    const { error } = await supabase.from("bookings").update({ status }).eq("id", id);
    if (error) {
      toast.error("Failed: " + error.message);
      return;
    }
    await supabase.from("notifications").insert({
      user_id: userId,
      title: status === "approved" ? "Booking Approved ✅" : "Booking Rejected ❌",
      message: `Your booking for ${routeName} has been ${status}.`,
    });
    toast.success(`Booking ${status}`);
    fetchData();
  };

  const deleteBooking = async (id: string) => {
    if (!confirm("Delete this completed booking? This cannot be undone.")) return;
    const { error } = await supabase.from("bookings").delete().eq("id", id);
    if (error) {
      toast.error("Failed: " + error.message);
    } else {
      toast.success("Booking deleted");
      fetchData();
    }
  };

  const deleteRoute = async (id: string, name: string) => {
    if (!confirm(`Delete route "${name}"? This cannot be undone.`)) return;
    const { error } = await supabase.from("routes").delete().eq("id", id);
    if (error) {
      toast.error("Failed: " + error.message);
    } else {
      toast.success("Route deleted");
      fetchData();
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const statusColor = (s: string) => {
    if (s === "approved") return "bg-success text-success-foreground";
    if (s === "rejected") return "bg-destructive text-destructive-foreground";
    return "bg-warning text-warning-foreground";
  };

  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto flex items-center justify-between h-16 px-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg gradient-primary flex items-center justify-center">
              <Bus className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-lg font-display font-bold text-foreground">KU Transport</span>
          </Link>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="text-xs">Admin</Badge>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-1" /> Logout
            </Button>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-display font-bold text-foreground mb-1">Admin Dashboard</h1>
          <p className="text-muted-foreground mb-8">Manage bookings, routes & reports</p>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total Bookings", value: stats.total, icon: Users, color: "text-foreground" },
            { label: "Pending", value: stats.pending, icon: Clock, color: "text-warning" },
            { label: "Approved", value: stats.approved, icon: CheckCircle, color: "text-success" },
            { label: "Rejected", value: stats.rejected, icon: XCircle, color: "text-destructive" },
          ].map((s) => (
            <Card key={s.label} className="shadow-card">
              <CardContent className="p-4 flex items-center gap-3">
                <s.icon className={`w-8 h-8 ${s.color}`} />
                <div>
                  <p className="text-2xl font-display font-bold text-foreground">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="bookings">
          <TabsList className="mb-6">
            <TabsTrigger value="bookings">Bookings</TabsTrigger>
            <TabsTrigger value="routes">Routes</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
          </TabsList>

          {/* Bookings Tab */}
          <TabsContent value="bookings">
            <div className="space-y-3">
              {bookings.length === 0 ? (
                <p className="text-muted-foreground">No bookings yet.</p>
              ) : (
                bookings.map((b) => (
                  <Card key={b.id} className="shadow-card">
                    <CardContent className="p-4">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-medium text-foreground">
                              {b.profiles?.full_name || "Unknown"}
                            </p>
                            <Badge className={statusColor(b.status)}>{b.status}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {b.schedules?.routes?.name || "Route"} • {b.travel_date} •{" "}
                            {b.schedules?.departure_time?.slice(0, 5)} • {b.seats} seat(s)
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {b.profiles?.email} {b.profiles?.student_id && `• ${b.profiles.student_id}`} • Payment: {b.payment_method || "N/A"}
                          </p>
                        </div>
                        <div className="flex gap-2 flex-wrap">
                          {b.status === "pending" && (
                            <>
                              <Button
                                size="sm"
                                onClick={() =>
                                  updateBooking(b.id, "approved", b.user_id, b.schedules?.routes?.name || "")
                                }
                              >
                                <CheckCircle className="w-3.5 h-3.5 mr-1" /> Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  updateBooking(b.id, "rejected", b.user_id, b.schedules?.routes?.name || "")
                                }
                              >
                                <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                              </Button>
                            </>
                          )}
                          {b.status === "approved" && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => generateReceipt(b)}
                              >
                                <FileText className="w-3.5 h-3.5 mr-1" /> Receipt
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-destructive hover:text-destructive"
                                onClick={() => deleteBooking(b.id)}
                              >
                                <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete
                              </Button>
                            </>
                          )}
                          {b.status === "rejected" && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              onClick={() => deleteBooking(b.id)}
                            >
                              <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Routes Tab */}
          <TabsContent value="routes">
            <div className="mb-4">
              <Button onClick={() => setShowRouteForm(true)}>
                <MapPin className="w-4 h-4 mr-1" /> Add Route
              </Button>
            </div>
            <div className="space-y-3">
              {routes.map((r) => (
                <Card key={r.id} className="shadow-card">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-foreground font-display">{r.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {r.origin} → {r.destination} • {r.estimated_duration || "N/A"}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Student: {Number(r.fare_student).toLocaleString()} UGX • Staff: {Number(r.fare_staff).toLocaleString()} UGX
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={r.is_active ? "default" : "secondary"}>
                          {r.is_active ? "Active" : "Inactive"}
                        </Badge>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditingRoute(r)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          onClick={() => deleteRoute(r.id, r.name)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Reports Tab */}
          <TabsContent value="reports">
            <div className="grid sm:grid-cols-3 gap-4">
              <Card className="shadow-card hover:shadow-elevated transition cursor-pointer" onClick={() => generateBookingSummaryReport(bookings)}>
                <CardContent className="p-6 text-center">
                  <BarChart3 className="w-10 h-10 mx-auto mb-3 text-primary" />
                  <p className="font-display font-semibold text-foreground">Booking Summary</p>
                  <p className="text-xs text-muted-foreground mt-1">Total bookings, status breakdown & revenue</p>
                  <Button size="sm" variant="outline" className="mt-4">
                    <Download className="w-3.5 h-3.5 mr-1" /> Download PDF
                  </Button>
                </CardContent>
              </Card>
              <Card className="shadow-card hover:shadow-elevated transition cursor-pointer" onClick={() => generateRoutePerformanceReport(bookings, routes)}>
                <CardContent className="p-6 text-center">
                  <MapPin className="w-10 h-10 mx-auto mb-3 text-primary" />
                  <p className="font-display font-semibold text-foreground">Route Performance</p>
                  <p className="text-xs text-muted-foreground mt-1">Bookings & revenue per route</p>
                  <Button size="sm" variant="outline" className="mt-4">
                    <Download className="w-3.5 h-3.5 mr-1" /> Download PDF
                  </Button>
                </CardContent>
              </Card>
              <Card className="shadow-card hover:shadow-elevated transition cursor-pointer" onClick={() => generateStudentActivityReport(bookings)}>
                <CardContent className="p-6 text-center">
                  <Users className="w-10 h-10 mx-auto mb-3 text-primary" />
                  <p className="font-display font-semibold text-foreground">Student Activity</p>
                  <p className="text-xs text-muted-foreground mt-1">Booking history per student</p>
                  <Button size="sm" variant="outline" className="mt-4">
                    <Download className="w-3.5 h-3.5 mr-1" /> Download PDF
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {showRouteForm && (
        <AdminRouteForm
          open={showRouteForm}
          onClose={() => setShowRouteForm(false)}
          onSaved={fetchData}
        />
      )}

      {editingRoute && (
        <AdminEditRouteForm
          open={!!editingRoute}
          onClose={() => setEditingRoute(null)}
          onSaved={fetchData}
          route={editingRoute}
        />
      )}
    </div>
  );
};

export default AdminDashboard;
