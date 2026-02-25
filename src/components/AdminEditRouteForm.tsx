import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import type { Tables } from "@/integrations/supabase/types";

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  route: Tables<"routes">;
}

const AdminEditRouteForm = ({ open, onClose, onSaved, route }: Props) => {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    origin: "",
    destination: "",
    estimated_duration: "",
    fare_student: "",
    fare_staff: "",
    fare_regular: "",
    stops: "",
    is_active: true,
  });

  useEffect(() => {
    setForm({
      name: route.name,
      origin: route.origin,
      destination: route.destination,
      estimated_duration: route.estimated_duration || "",
      fare_student: String(route.fare_student),
      fare_staff: String(route.fare_staff),
      fare_regular: String(route.fare_regular),
      stops: route.stops?.join(", ") || "",
      is_active: route.is_active,
    });
  }, [route]);

  const handleSubmit = async () => {
    if (!form.name || !form.origin || !form.destination) {
      toast.error("Name, origin, and destination are required");
      return;
    }
    setLoading(true);
    const { error } = await supabase
      .from("routes")
      .update({
        name: form.name,
        origin: form.origin,
        destination: form.destination,
        estimated_duration: form.estimated_duration || null,
        fare_student: Number(form.fare_student) || 0,
        fare_staff: Number(form.fare_staff) || 0,
        fare_regular: Number(form.fare_regular) || 0,
        stops: form.stops ? form.stops.split(",").map((s) => s.trim()) : [],
        is_active: form.is_active,
      })
      .eq("id", route.id);
    setLoading(false);
    if (error) {
      toast.error("Failed: " + error.message);
    } else {
      toast.success("Route updated!");
      onSaved();
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">Edit Route</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Route Name</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                maxLength={100}
              />
            </div>
            <div>
              <Label>Duration</Label>
              <Input
                value={form.estimated_duration}
                onChange={(e) => setForm({ ...form, estimated_duration: e.target.value })}
                maxLength={50}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Origin</Label>
              <Input
                value={form.origin}
                onChange={(e) => setForm({ ...form, origin: e.target.value })}
                maxLength={100}
              />
            </div>
            <div>
              <Label>Destination</Label>
              <Input
                value={form.destination}
                onChange={(e) => setForm({ ...form, destination: e.target.value })}
                maxLength={100}
              />
            </div>
          </div>
          <div>
            <Label>Stops (comma separated)</Label>
            <Input
              value={form.stops}
              onChange={(e) => setForm({ ...form, stops: e.target.value })}
              maxLength={500}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Student Fare (UGX)</Label>
              <Input
                type="number"
                value={form.fare_student}
                onChange={(e) => setForm({ ...form, fare_student: e.target.value })}
              />
            </div>
            <div>
              <Label>Staff Fare (UGX)</Label>
              <Input
                type="number"
                value={form.fare_staff}
                onChange={(e) => setForm({ ...form, fare_staff: e.target.value })}
              />
            </div>
            <div>
              <Label>Regular Fare (UGX)</Label>
              <Input
                type="number"
                value={form.fare_regular}
                onChange={(e) => setForm({ ...form, fare_regular: e.target.value })}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              className="rounded border-input"
              id="is_active"
            />
            <Label htmlFor="is_active">Active</Label>
          </div>
          <Button onClick={handleSubmit} disabled={loading} className="w-full">
            {loading ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AdminEditRouteForm;
