import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import type { Tables } from "@/integrations/supabase/types";

interface Props {
  open: boolean;
  onClose: () => void;
  schedule: Tables<"schedules">;
  route: Tables<"routes">;
  onBooked: () => void;
}

const BookingDialog = ({ open, onClose, schedule, route, onBooked }: Props) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [travelDate, setTravelDate] = useState("");
  const [seats, setSeats] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState("mobile_money");

  const handleBook = async () => {
    if (!travelDate) {
      toast.error("Please select a travel date");
      return;
    }
    setLoading(true);
    const { error } = await supabase.from("bookings").insert({
      user_id: user!.id,
      schedule_id: schedule.id,
      travel_date: travelDate,
      seats,
      payment_method: paymentMethod,
      status: "pending",
    });
    setLoading(false);
    if (error) {
      toast.error("Booking failed: " + error.message);
    } else {
      toast.success("Booking submitted! Awaiting admin approval.");
      onBooked();
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">Book Trip</DialogTitle>
          <DialogDescription>
            {route.name} — Departs at {schedule.departure_time?.slice(0, 5)}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div>
            <Label>Travel Date</Label>
            <Input
              type="date"
              value={travelDate}
              onChange={(e) => setTravelDate(e.target.value)}
              min={new Date().toISOString().split("T")[0]}
            />
          </div>
          <div>
            <Label>Number of Seats</Label>
            <Input
              type="number"
              min={1}
              max={5}
              value={seats}
              onChange={(e) => setSeats(Number(e.target.value))}
            />
          </div>
          <div>
            <Label>Payment Method</Label>
            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mobile_money">Mobile Money</SelectItem>
                <SelectItem value="card">Card</SelectItem>
                <SelectItem value="cash">Cash</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="bg-muted/50 p-3 rounded-lg text-sm">
            <p className="text-muted-foreground">
              Fare: <span className="font-semibold text-foreground">{(Number(route.fare_student) * seats).toLocaleString()} UGX</span>
              {seats > 1 && ` (${Number(route.fare_student).toLocaleString()} × ${seats})`}
            </p>
          </div>
          <Button onClick={handleBook} disabled={loading} className="w-full">
            {loading ? "Submitting..." : "Confirm Booking"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BookingDialog;
