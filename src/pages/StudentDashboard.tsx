import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Bus, MapPin, Clock, Bell, LogOut, Plus, Calendar, Download } from "lucide-react";
import { motion } from "framer-motion";
import BookingDialog from "@/components/BookingDialog";
import { generateReceipt } from "@/lib/pdf-utils";
import type { Tables } from "@/integrations/supabase/types";

type Route = Tables<"routes">;
type Schedule = Tables<"schedules">;
type Booking = Tables<"bookings">;
type Notification = Tables<"notifications">;

const StudentDashboard = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [routes, setRoutes] = useState<(Route & { schedules: Schedule[] })[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [selectedSchedule, setSelectedSchedule] = useState<{ schedule: Schedule; route: Route } | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    const [routesRes, bookingsRes, notifRes] = await Promise.all([
      supabase.from("routes").select("*, schedules(*)").eq("is_active", true),
      supabase
        .from("bookings")
        .select("*, schedules(*, routes(*))")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);
    if (routesRes.data) setRoutes(routesRes.data as any);
    if (bookingsRes.data) {
      // Attach profile info for receipt generation
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, email, student_id")
        .eq("user_id", user!.id)
        .single();
      const enriched = (bookingsRes.data as any[]).map((b) => ({
        ...b,
        profiles: profile,
      }));
      setBookings(enriched);
    }
    if (notifRes.data) setNotifications(notifRes.data);
    setLoading(false);
  };

  useEffect(() => {
    if (user) fetchData();
  }, [user]);

  // Realtime notifications
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("student-notifications")
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${user.id}`,
      }, (payload) => {
        const n = payload.new as Notification;
        setNotifications((prev) => [n, ...prev]);
        toast.info(n.title, { description: n.message });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const markRead = async (id: string) => {
    await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const statusColor = (s: string) => {
    if (s === "approved") return "bg-success text-success-foreground";
    if (s === "rejected") return "bg-destructive text-destructive-foreground";
    return "bg-warning text-warning-foreground";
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

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <nav className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto flex items-center justify-between h-16 px-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg gradient-primary flex items-center justify-center">
              <Bus className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-lg font-display font-bold text-foreground">KU Transport</span>
          </Link>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Bell className="w-5 h-5 text-muted-foreground" />
              {notifications.filter((n) => !n.is_read).length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center font-bold">
                  {notifications.filter((n) => !n.is_read).length}
                </span>
              )}
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-1" /> Logout
            </Button>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-display font-bold text-foreground mb-1">Student Dashboard</h1>
          <p className="text-muted-foreground mb-8">Browse routes and manage your bookings</p>
        </motion.div>

        {/* Notifications */}
        {notifications.filter((n) => !n.is_read).length > 0 && (
          <div className="mb-8 space-y-2">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">New Notifications</h2>
            {notifications.filter((n) => !n.is_read).map((n) => (
              <div
                key={n.id}
                className="bg-card border border-border rounded-lg p-4 flex items-start justify-between gap-4 shadow-card cursor-pointer hover:bg-muted/50 transition"
                onClick={() => markRead(n.id)}
              >
                <div>
                  <p className="font-medium text-foreground">{n.title}</p>
                  <p className="text-sm text-muted-foreground">{n.message}</p>
                </div>
                <Badge variant="secondary" className="text-xs shrink-0">New</Badge>
              </div>
            ))}
          </div>
        )}

        {/* Routes */}
        <section className="mb-10">
          <h2 className="text-xl font-display font-semibold text-foreground mb-4">Available Routes</h2>
          {routes.length === 0 ? (
            <p className="text-muted-foreground">No routes available yet. Check back soon!</p>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {routes.map((route) => (
                <Card key={route.id} className="shadow-card">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <MapPin className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-lg font-display">{route.name}</CardTitle>
                        <p className="text-sm text-muted-foreground">
                          {route.origin} → {route.destination}
                        </p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-3 text-sm mb-3">
                      {route.estimated_duration && (
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="w-3.5 h-3.5" /> {route.estimated_duration}
                        </span>
                      )}
                      <span className="font-medium text-primary">
                        Student: {Number(route.fare_student).toLocaleString()} UGX
                      </span>
                    </div>
                    {route.stops && route.stops.length > 0 && (
                      <p className="text-xs text-muted-foreground mb-3">
                        Stops: {route.stops.join(" → ")}
                      </p>
                    )}
                    <div className="space-y-2">
                      {(route as any).schedules
                        ?.filter((s: Schedule) => s.is_active)
                        .map((s: Schedule) => (
                          <div
                            key={s.id}
                            className="flex items-center justify-between p-2 rounded-md bg-muted/50"
                          >
                            <div className="flex items-center gap-2 text-sm">
                              <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                              <span>{s.departure_time?.slice(0, 5)}</span>
                              {s.arrival_time && <span>→ {s.arrival_time.slice(0, 5)}</span>}
                              <Badge variant="outline" className="text-xs capitalize">{s.day_type}</Badge>
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedSchedule({ schedule: s, route })}
                            >
                              <Plus className="w-3 h-3 mr-1" /> Book
                            </Button>
                          </div>
                        ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* My Bookings */}
        <section>
          <h2 className="text-xl font-display font-semibold text-foreground mb-4">My Bookings</h2>
          {bookings.length === 0 ? (
            <p className="text-muted-foreground">No bookings yet. Book a route above!</p>
          ) : (
            <div className="space-y-3">
              {bookings.map((b) => (
                <div
                  key={b.id}
                  className="bg-card border border-border rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-card"
                >
                  <div>
                    <p className="font-medium text-foreground">
                      {b.schedules?.routes?.name || "Route"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {b.travel_date} • {b.schedules?.departure_time?.slice(0, 5)} •{" "}
                      {b.seats} seat(s) • Payment: {(b.payment_method || "N/A").replace("_", " ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={statusColor(b.status)}>{b.status}</Badge>
                    {b.status === "approved" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => generateReceipt(b)}
                      >
                        <Download className="w-3.5 h-3.5 mr-1" /> Receipt
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {selectedSchedule && (
        <BookingDialog
          open={!!selectedSchedule}
          onClose={() => setSelectedSchedule(null)}
          schedule={selectedSchedule.schedule}
          route={selectedSchedule.route}
          onBooked={fetchData}
        />
      )}
    </div>
  );
};

export default StudentDashboard;
