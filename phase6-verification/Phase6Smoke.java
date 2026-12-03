import java.time.LocalDateTime;
import com.localworker.backend.service.BookingSchedulePolicy;
public class Phase6Smoke {
 static int count;
 static void check(boolean b){if(!b) throw new AssertionError();count++;}
 static void rejects(LocalDateTime t,LocalDateTime now){try{BookingSchedulePolicy.validate(t,now);throw new AssertionError();}catch(IllegalStateException expected){count++;}}
 public static void main(String[] args){var t=LocalDateTime.of(2027,1,1,10,0);check(BookingSchedulePolicy.overlaps(t,t));check(BookingSchedulePolicy.overlaps(t,t.plusMinutes(59)));check(BookingSchedulePolicy.overlaps(t,t.minusMinutes(59)));check(!BookingSchedulePolicy.overlaps(t,t.plusHours(1)));check(!BookingSchedulePolicy.overlaps(t,t.minusHours(1)));rejects(t,t);rejects(t.minusSeconds(1),t);rejects(null,t);BookingSchedulePolicy.validate(t.plusSeconds(1),t);count++;System.out.println(count+" checks passed");}
}
